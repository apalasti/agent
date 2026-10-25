import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { loadConfig } from "./config.ts";

const PI = "@earendil-works/pi-coding-agent";
const PI_ENTRY = `${process.env.HOME}/.pi/agent/install/releases/1.4.0/node_modules/${PI}/dist/index.js`;
registerHooks({ resolve: (specifier, context, next) => next(specifier === PI ? PI_ENTRY : specifier, context) });
const { ProcessManager } = await import("./process-manager.ts");
type Managed = import("./process-manager.ts").Managed;

const managers: InstanceType<typeof ProcessManager>[] = [];
const dirs: string[] = [];
after(async () => {
  await Promise.all(managers.map((manager) => manager.shutdown()));
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

async function setup(overrides: Partial<ReturnType<typeof loadConfig>> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "bg-bash-test-"));
  dirs.push(dir);
  const events = { backgroundExits: [] as Managed[], ceilings: [] as Managed[] };
  const manager = new ProcessManager(
    { ...loadConfig({}), outputDir: join(dir, "out"), ...overrides },
    { onBackgroundExit: (m) => events.backgroundExits.push(m), onCeiling: (m) => events.ceilings.push(m) },
  );
  managers.push(manager);
  await manager.initialize("session-1");
  const spawn = (command: string) => manager.spawn(command, dir, process.env, () => {});
  return { dir, manager, events, spawn };
}

function groupAlive(pgid: number): boolean {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
}

describe("ProcessManager", () => {
  it("creates a private run directory", async () => {
    const { dir } = await setup();
    assert.equal(statSync(join(dir, "out", "session-1")).mode & 0o777, 0o700);
  });

  it("captures output and exit code of a command that finishes", async () => {
    const { manager } = await setup();
    const chunks: Buffer[] = [];
    const m = manager.spawn("echo hello; echo oops >&2; exit 3", process.cwd(), process.env, (b) => chunks.push(b));
    const exit = await m.exit;
    assert.equal(exit.exitCode, 3);
    assert.equal(m.exited, exit);
    assert.equal(m.output.lines(2), "hello\noops");
    assert.match(Buffer.concat(chunks).toString(), /hello/);
    assert.equal(readFileSync(m.logPath, "utf8"), "hello\noops\n");
    assert.deepEqual(manager.active(), []);
    assert.equal(manager.get(m.pgid), m);
  });

  it("puts the command in its own process group", async () => {
    const { spawn } = await setup();
    const m = spawn("sleep 5");
    assert.equal(groupAlive(m.pgid), true);
    assert.notEqual(m.pgid, process.pid);
  });

  it("records redirect targets and delegation", async () => {
    const { spawn } = await setup();
    const m = spawn("for i in 1 2 3; do echo $i >> out.log; done");
    assert.deepEqual(m.redirects, ["out.log"]);
    assert.equal(m.delegated, false);
    await m.exit;
    assert.equal(m.output.bytes, 0);
    assert.equal(m.lastOutputAt, undefined);
  });

  it("wait returns undefined on timeout and leaves a silent process running", async () => {
    const { manager, spawn } = await setup();
    const m = spawn("while :; do :; done");
    manager.toBackground(m);
    const started = Date.now();
    assert.equal(await manager.wait(m, 0.3), undefined);
    assert.ok(Date.now() - started < 1000);
    assert.equal(m.waiting, 0);
    assert.deepEqual(manager.active(), [m]);
    const exit = await manager.kill(m, "agent");
    assert.equal(exit.killedBy, "agent");
    assert.equal(exit.signal, "SIGTERM");
    assert.equal(groupAlive(m.pgid), false);
  });

  it("wait returns the exit when the process finishes first, and no completion callback fires", async () => {
    const { manager, events, spawn } = await setup();
    const m = spawn("sleep 0.3; echo done");
    manager.toBackground(m);
    const exit = await manager.wait(m, 5);
    assert.equal(exit?.exitCode, 0);
    assert.equal(m.reported, true);
    await sleep(100);
    assert.deepEqual(events.backgroundExits, []);
  });

  it("an aborted wait ends without killing the process", async () => {
    const { manager, spawn } = await setup();
    const m = spawn("sleep 5");
    manager.toBackground(m);
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 100);
    assert.equal(await manager.wait(m, 5, controller.signal), undefined);
    assert.equal(m.exited, undefined);
    assert.equal(groupAlive(m.pgid), true);
  });

  it("reports a background exit once when nobody is waiting", async () => {
    const { manager, events, spawn } = await setup();
    const m = spawn("sleep 0.2");
    manager.toBackground(m);
    await m.exit;
    assert.deepEqual(events.backgroundExits, [m]);
    assert.equal(m.reported, true);
  });

  it("does not report the exit of a foreground command", async () => {
    const { events, spawn } = await setup();
    await spawn("true").exit;
    await sleep(50);
    assert.deepEqual(events.backgroundExits, []);
  });

  it("kill escalates to SIGKILL when the group ignores SIGTERM", async () => {
    const { manager, spawn } = await setup();
    const m = spawn("trap '' TERM; sleep 30; echo survived");
    await sleep(200);
    manager.toBackground(m);
    const started = Date.now();
    const exit = await manager.kill(m, "agent");
    const took = Date.now() - started;
    assert.ok(took >= 2900 && took < 5000, `took ${took}ms`);
    assert.equal(exit.signal, "SIGKILL");
    assert.equal(groupAlive(m.pgid), false);
    assert.deepEqual(manager.active(), []);
  });

  it("kills a group member that outlives the shell", async () => {
    const { manager, spawn } = await setup();
    const m = spawn("(trap '' TERM; sleep 30) & sleep 30");
    await sleep(200);
    await manager.kill(m, "agent");
    assert.equal(groupAlive(m.pgid), true);
    await sleep(3200);
    assert.equal(groupAlive(m.pgid), false);
  });

  it("kills at the ceiling and reports it, not as a background exit", async () => {
    const { manager, events, spawn } = await setup({ ceilingSec: 0.4 });
    const m = spawn("sleep 30");
    manager.toBackground(m);
    const exit = await m.exit;
    assert.equal(exit.killedBy, "ceiling");
    await sleep(50);
    assert.deepEqual(events.ceilings, [m]);
    assert.deepEqual(events.backgroundExits, []);
  });

  it("a ceiling kill during a wait is returned by the wait instead of a message", async () => {
    const { manager, events, spawn } = await setup({ ceilingSec: 0.4 });
    const m = spawn("sleep 30");
    manager.toBackground(m);
    const exit = await manager.wait(m, 5);
    assert.equal(exit?.killedBy, "ceiling");
    await sleep(50);
    assert.deepEqual(events.ceilings, []);
  });

  it("shutdown kills every group without callbacks", async () => {
    const { manager, events, spawn } = await setup();
    const a = spawn("sleep 30");
    const b = spawn("sleep 30");
    manager.toBackground(a);
    manager.toBackground(b);
    await manager.shutdown();
    assert.equal((await a.exit).killedBy, "shutdown");
    assert.equal((await b.exit).killedBy, "shutdown");
    assert.equal(groupAlive(a.pgid) || groupAlive(b.pgid), false);
    assert.deepEqual(events.backgroundExits, []);
    assert.deepEqual(events.ceilings, []);
  });
});
