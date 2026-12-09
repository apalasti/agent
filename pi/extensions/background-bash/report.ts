import { truncateTail } from "@earendil-works/pi-coding-agent";
import type { Config } from "./config.ts";
import { redirectBytes, type Exit, type Managed } from "./process-manager.ts";

const STATUS_LINES = 15;
const GROWTH_WINDOW_MS = 60_000;
const DELEGATED_HINT = "Runs in a container or remote host: killing the client may leave it running; check docker ps / docker stop.";

function size(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function seconds(ms: number): string {
  return `${Math.round(ms / 1000)}s`;
}

function duration(sec: number): string {
  const s = Math.round(sec);
  if (s < 60) return `${s}s`;
  return s % 60 === 0 ? `${s / 60}m` : `${Math.floor(s / 60)}m${s % 60}s`;
}

function fenced(text: string): string {
  const longestRun = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longestRun + 1);
  return `${fence}\n${text}\n${fence}`;
}

function headline(prefix: string, command: string): string {
  return /[\n`]/.test(command) ? `${prefix}:\n${fenced(command)}` : `${prefix}: \`${command}\``;
}

function redirectGrowth(m: Managed, now: number): number {
  const baseline = m.redirectSamples.findLast((s) => s.at <= now - GROWTH_WINDOW_MS) ?? m.redirectSamples[0];
  return baseline ? Math.max(0, redirectBytes(m) - baseline.bytes) : 0;
}

function tail(m: Managed): string {
  const { content, truncated, outputLines } = truncateTail(m.output.lines(Number.MAX_SAFE_INTEGER));
  return truncated ? `${content}\n\n[Showing the last ${outputLines} lines. Full output: ${m.logPath}]` : content;
}

export function statusReport(m: Managed, now: number, config: Config): string {
  const files = m.redirects.length > 0;
  const logLabel = ["log", ...m.redirects].join("+");
  const bytes = m.output.bytes + (files ? redirectBytes(m) : 0);
  const growth = m.output.bytesSince(now - GROWTH_WINDOW_MS) + (files ? redirectGrowth(m, now) : 0);
  const window = seconds(Math.min(GROWTH_WINDOW_MS, now - m.startedAt));
  return [
    headline(`Still running after ${seconds(now - m.startedAt)}`, m.command),
    `PGID ${m.pgid} · no output for ${seconds(now - (m.lastOutputAt ?? m.startedAt))} · ${logLabel} ${size(bytes)} (+${size(growth)} in the last ${window})`,
    "Last output:",
    m.output.lines(STATUS_LINES) || "(no output yet)",
    `Full output: ${m.logPath}`,
    `Decide: bash_process wait (pgid ${m.pgid}, up to ${config.maxWaitSec}s), peek, or kill. It is killed at ${duration(config.ceilingSec)}.`,
    ...(m.delegated ? [DELEGATED_HINT] : []),
  ].join("\n");
}

function foregroundStatus(exit: Exit): string | undefined {
  if (exit.killedBy === "abort") return "Command aborted";
  if (exit.killedBy) return `Command killed (${exit.killedBy === "ceiling" ? "ceiling reached" : exit.killedBy}), exit code ${exit.exitCode}`;
  return exit.exitCode === 0 ? undefined : `Command exited with code ${exit.exitCode}`;
}

function ending(exit: Exit, elapsed: string): string {
  const how = `exit ${exit.exitCode}${exit.signal ? `, ${exit.signal}` : ""}`;
  if (exit.killedBy === "ceiling") return `Killed at the ceiling after ${elapsed} (${how})`;
  if (exit.killedBy) return `Killed after ${elapsed} (${how})`;
  return `Exited with code ${exit.exitCode} after ${elapsed}`;
}

export function finalReport(m: Managed, exit: Exit): string {
  if (!m.background) {
    const status = foregroundStatus(exit);
    const text = tail(m) || (status && exit.killedBy === "abort" ? "" : "(no output)");
    return [text, status].filter(Boolean).join("\n\n");
  }
  return [
    headline(ending(exit, seconds((m.endedAt ?? Date.now()) - m.startedAt)), m.command),
    ...(m.redirects.length > 0 ? [`Output was redirected to ${m.redirects.join(", ")}.`] : []),
    ...(exit.killedBy && m.delegated ? [DELEGATED_HINT] : []),
    "Last output:",
    tail(m) || "(no output)",
    `Full output: ${m.logPath}`,
  ].join("\n");
}
