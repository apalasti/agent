import {
  getAgentDir,
  isToolCallEventType,
  type BashToolDetails,
  type ExtensionAPI,
  type ExtensionContext,
  type ToolResultEventResult,
} from "@earendil-works/pi-coding-agent";
import { renameSync, rmSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Config } from "./config.ts";
import type { Managed, ProcessManager } from "./process-manager.ts";
import { finalReport, statusReport } from "./report.ts";

export type Details = BashToolDetails & { pgid: number; active: boolean };

const FOLLOW = fileURLToPath(new URL("./follow.mjs", import.meta.url));

function shellEnv(ctx: ExtensionContext): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "PATH";
  const binDir = join(getAgentDir(), "bin");
  const path = env[pathKey] ?? "";
  if (!path.split(delimiter).includes(binDir)) env[pathKey] = [binDir, path].filter(Boolean).join(delimiter);
  for (const key of ["PI_SESSION_ID", "PI_SESSION_FILE", "PI_PROVIDER", "PI_MODEL", "PI_REASONING_LEVEL"]) delete env[key];
  env.PI_SESSION_ID = ctx.sessionManager.getSessionId();
  const sessionFile = ctx.sessionManager.getSessionFile();
  if (sessionFile) env.PI_SESSION_FILE = sessionFile;
  if (ctx.model) {
    env.PI_PROVIDER = ctx.model.provider;
    env.PI_MODEL = ctx.model.id;
  }
  if (ctx.thinkingLevel) env.PI_REASONING_LEVEL = ctx.thinkingLevel;
  return env;
}

function quote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function writeAtomic(path: string, data: string): void {
  writeFileSync(`${path}.tmp`, data, { mode: 0o600 });
  renameSync(`${path}.tmp`, path);
}

function textOf(content: { type: string; text?: string }[]): string {
  return content.map((block) => block.text ?? "").join("");
}

export function registerInterception(pi: ExtensionAPI, manager: ProcessManager, config: Config): void {
  const runs = new Map<string, { m: Managed; release: () => void }>();

  function follow(command: string, timeout: number | undefined, ctx: ExtensionContext): { m: Managed; shim: string; release: () => void } {
    const m = manager.spawn(command, ctx.cwd, shellEnv(ctx), () => {});
    try {
      const handoffSec = clamp(timeout !== undefined && Number.isFinite(timeout) ? timeout : config.handoffSec, 1, config.maxHandoffSec);
      const base = m.logPath.replace(/\.log$/, "");
      const ctl = { logPath: m.logPath, handoffAt: m.startedAt + handoffSec * 1000, donePath: `${base}.done` };
      writeAtomic(`${base}.ctl.json`, JSON.stringify(ctl));
      let followed = true;
      void m.exit.then((exit) => {
        if (followed) writeAtomic(ctl.donePath, JSON.stringify({ exitCode: exit.exitCode }));
      });
      const release = () => {
        followed = false;
        for (const path of [`${base}.ctl.json`, ctl.donePath, `${ctl.donePath}.tmp`]) rmSync(path, { force: true });
      };
      return { m, shim: [process.execPath, FOLLOW, `${base}.ctl.json`].map(quote).join(" "), release };
    } catch (error) {
      void manager.kill(m, "abort");
      throw error;
    }
  }

  pi.on("tool_call", (event, ctx) => {
    if (!isToolCallEventType("bash", event)) return;
    const { command, timeout } = event.input;
    try {
      const { m, shim, release } = follow(command, timeout, ctx);
      runs.set(event.toolCallId, { m, release });
      event.input.command = shim;
      delete event.input.timeout;
    } catch (error) {
      if (ctx.hasUI) ctx.ui.notify(`background-bash: running \`${command}\` as plain bash: ${error instanceof Error ? error.message : String(error)}`, "warning");
    }
  });

  pi.on("tool_result", async (event, ctx): Promise<ToolResultEventResult | undefined> => {
    const run = runs.get(event.toolCallId);
    if (!run) return;
    runs.delete(event.toolCallId);
    run.release();
    const { m } = run;
    const reply = (text: string, isError: boolean): ToolResultEventResult => {
      const details: Details = { ...(event.details as BashToolDetails | undefined), pgid: m.pgid, active: !m.exited };
      return { content: [{ type: "text", text }], details, isError };
    };
    if (!m.exited && !event.isError) {
      manager.toBackground(m);
      return reply(statusReport(m, Date.now(), config), false);
    }
    const followerFailed = !m.exited && !ctx.signal?.aborted;
    const exit = m.exited ?? (await manager.kill(m, "abort"));
    const text = finalReport(m, exit);
    return reply(followerFailed ? `${text}\n\nThe follower ended before the command did: ${textOf(event.content)}` : text, exit.exitCode !== 0);
  });

  pi.on("tool_execution_end", (event) => {
    const run = runs.get(event.toolCallId);
    if (!run) return;
    runs.delete(event.toolCallId);
    run.release();
    void manager.kill(run.m, "abort");
  });
}
