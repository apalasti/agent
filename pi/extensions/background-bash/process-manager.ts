import { getShellConfig } from "@earendil-works/pi-coding-agent";
import { spawn, type ChildProcess } from "node:child_process";
import { createWriteStream, statSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { constants } from "node:os";
import { join, resolve } from "node:path";
import { isDelegated, redirectTargets } from "./classify.ts";
import type { Config } from "./config.ts";
import { OutputTail } from "./output-tail.ts";

export type Exit = { exitCode: number; signal?: string; killedBy?: "agent" | "ceiling" | "abort" | "shutdown" };

export type Sample = { at: number; bytes: number };

export type Managed = {
  pgid: number;
  command: string;
  cwd: string;
  startedAt: number;
  logPath: string;
  output: OutputTail;
  lastOutputAt?: number;
  redirects: string[];
  redirectSamples: Sample[];
  delegated: boolean;
  background: boolean;
  waiting: number;
  reported: boolean;
  nudges: number;
  exit: Promise<Exit>;
  exited?: Exit;
  endedAt?: number;
};

const KILL_GRACE_MS = 3000;
const EXIT_STDIO_GRACE_MS = 100;
const SAMPLE_EVERY_MS = 5000;
const SAMPLE_WINDOW_MS = 120_000;

export function redirectBytes(m: Pick<Managed, "cwd" | "redirects">): number {
  let total = 0;
  for (const target of m.redirects) {
    try {
      total += statSync(resolve(m.cwd, target)).size;
    } catch {}
  }
  return total;
}

// killpg reaches members one by one; stopped first, a shell cannot see its child die and run on before its own signal lands.
function signalGroup(pgid: number, signal: NodeJS.Signals): void {
  try {
    process.kill(-pgid, "SIGSTOP");
    process.kill(-pgid, signal);
    if (signal !== "SIGKILL") process.kill(-pgid, "SIGCONT");
  } catch {}
}

export class ProcessManager {
  private runDir?: string;
  private processes = new Map<number, Managed>();
  private killedBy = new Map<Managed, NonNullable<Exit["killedBy"]>>();
  private config: Config;
  private events: { onBackgroundExit(m: Managed): void; onCeiling(m: Managed): void };

  constructor(config: Config, events: { onBackgroundExit(m: Managed): void; onCeiling(m: Managed): void }) {
    this.config = config;
    this.events = events;
  }

  async initialize(sessionId: string): Promise<void> {
    const runDir = join(this.config.outputDir, sessionId);
    await mkdir(runDir, { recursive: true, mode: 0o700 });
    this.runDir = runDir;
  }

  spawn(command: string, cwd: string, env: NodeJS.ProcessEnv, onData: (b: Buffer) => void): Managed {
    if (!this.runDir) throw new Error("background-bash: no session started");
    const { shell, args } = getShellConfig();
    const child = spawn(shell, [...args, command], { cwd, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    if (!child.pid) throw new Error(`Could not start ${shell} in ${cwd}`);
    const pgid = child.pid;
    const log = createWriteStream(join(this.runDir, `${pgid}.log`), { mode: 0o600 });
    log.on("error", () => {});

    const { promise: exit, resolve: resolveExit } = Promise.withResolvers<Exit>();
    const redirects = redirectTargets(command);
    const m: Managed = {
      pgid,
      command,
      cwd,
      startedAt: Date.now(),
      logPath: log.path as string,
      output: new OutputTail(),
      redirects,
      redirectSamples: [],
      delegated: isDelegated(command),
      background: false,
      waiting: 0,
      reported: false,
      nudges: 0,
      exit,
    };
    this.processes.set(pgid, m);

    const sample = () => {
      const at = Date.now();
      m.redirectSamples = [...m.redirectSamples.filter((s) => at - s.at < SAMPLE_WINDOW_MS), { at, bytes: redirectBytes(m) }];
    };
    if (redirects.length > 0) sample();
    const sampler = redirects.length > 0 ? setInterval(sample, SAMPLE_EVERY_MS) : undefined;
    const ceiling = setTimeout(() => void this.kill(m, "ceiling"), this.config.ceilingSec * 1000);

    const handle = (b: Buffer) => {
      m.output.append(b);
      m.lastOutputAt = Date.now();
      log.write(b);
      onData(b);
    };
    child.stdout!.on("data", handle);
    child.stderr!.on("data", handle);

    this.onExit(child, (code, signal) => {
      clearInterval(sampler);
      clearTimeout(ceiling);
      log.end(() => {
        const killedBy = this.killedBy.get(m);
        const exitCode = code ?? 128 + (signal ? (constants.signals[signal as NodeJS.Signals] ?? 0) : 0);
        m.endedAt = Date.now();
        m.exited = { exitCode, ...(signal ? { signal } : {}), ...(killedBy ? { killedBy } : {}) };
        if (m.background && m.waiting === 0 && !m.reported) {
          m.reported = true;
          if (killedBy === "ceiling") this.events.onCeiling(m);
          else this.events.onBackgroundExit(m);
        }
        resolveExit(m.exited);
      });
    });
    return m;
  }

  get(pgid: number): Managed | undefined {
    return this.processes.get(pgid);
  }

  active(): Managed[] {
    return [...this.processes.values()].filter((m) => !m.exited);
  }

  toBackground(m: Managed): void {
    m.background = true;
  }

  async wait(m: Managed, seconds: number, signal?: AbortSignal): Promise<Exit | undefined> {
    if (!m.exited) {
      m.waiting++;
      try {
        await new Promise<void>((done) => {
          const finish = () => {
            clearTimeout(timer);
            signal?.removeEventListener("abort", finish);
            done();
          };
          const timer = setTimeout(finish, seconds * 1000);
          signal?.addEventListener("abort", finish, { once: true });
          if (signal?.aborted) finish();
          void m.exit.then(finish);
        });
      } finally {
        m.waiting--;
      }
    }
    if (m.exited) m.reported = true;
    return m.exited;
  }

  async kill(m: Managed, by: NonNullable<Exit["killedBy"]>): Promise<Exit> {
    if (m.exited) return m.exited;
    if (by !== "ceiling") m.reported = true;
    if (!this.killedBy.has(m)) {
      this.killedBy.set(m, by);
      signalGroup(m.pgid, "SIGTERM");
      setTimeout(() => signalGroup(m.pgid, "SIGKILL"), KILL_GRACE_MS);
    }
    return m.exit;
  }

  async shutdown(): Promise<void> {
    await Promise.all(this.active().map((m) => this.kill(m, "shutdown")));
  }

  // A shell can exit while a descendant keeps its stdout open; resolve once the pipes go idle, as pi's bash does.
  private onExit(child: ChildProcess, done: (code: number | null, signal: NodeJS.Signals | null) => void): void {
    let exited: [number | null, NodeJS.Signals | null] | undefined;
    let open = 2;
    let idle: NodeJS.Timeout | undefined;
    let finished = false;
    const finish = () => {
      if (finished || !exited) return;
      finished = true;
      clearTimeout(idle);
      child.stdout?.destroy();
      child.stderr?.destroy();
      done(...exited);
    };
    const armIdle = () => {
      if (!exited) return;
      clearTimeout(idle);
      idle = setTimeout(finish, EXIT_STDIO_GRACE_MS);
    };
    for (const stream of [child.stdout, child.stderr]) {
      stream?.on("data", armIdle);
      stream?.once("end", () => {
        if (--open === 0) finish();
      });
    }
    child.once("exit", (code, signal) => {
      exited = [code, signal];
      if (open === 0) finish();
      else armIdle();
    });
    child.once("error", () => {
      exited ??= [127, null];
      finish();
    });
  }
}
