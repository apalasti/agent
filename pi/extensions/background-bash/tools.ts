import { StringEnum } from "@earendil-works/pi-ai";
import type { AgentToolResult, ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import type { Config } from "./config.ts";
import type { Managed, ProcessManager } from "./process-manager.ts";
import { finalReport, statusReport } from "./report.ts";

type Details = { pgid: number; active: boolean };

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function result(content: string, m: Managed): AgentToolResult<Details> {
  return { content: [{ type: "text", text: content }], details: { pgid: m.pgid, active: !m.exited } };
}

export function registerProcessTool(pi: ExtensionAPI, manager: ProcessManager, config: Config): void {
  pi.registerTool({
    name: "bash_process",
    label: "bash process",
    description: [
      "Manage a bash command that is still running in the background after its timeout (identified by the PGID in its status report).",
      `list: status of every running command. peek: status of one, without waiting. wait: block until it exits or \`seconds\` pass (default ${config.waitSec}, max ${config.maxWaitSec}), then return its result or a fresh status. kill: SIGTERM its process group, SIGKILL after 3s, return its final output.`,
      "If you stop without waiting or killing, you are told again when it finishes.",
    ].join(" "),
    promptSnippet: "Wait for, peek at, or kill a bash command still running in the background",
    promptGuidelines: [
      `A bash command still running after its \`timeout\` (seconds, default ${config.handoffSec}, max ${config.maxHandoffSec}) is not killed: bash returns a status report with its PGID and the command keeps running in the background. Decide with bash_process whether to wait for it, peek at it, or kill it.`,
    ],
    parameters: Type.Object({
      action: StringEnum(["list", "peek", "wait", "kill"] as const),
      pgid: Type.Optional(Type.Number({ description: "PGID from the status report; may be omitted when only one command is running" })),
      seconds: Type.Optional(Type.Number({ description: `wait only: longest to block (default ${config.waitSec}, max ${config.maxWaitSec})` })),
    }),
    async execute(_toolCallId, { action, pgid, seconds }, signal) {
      const active = manager.active();
      if (action === "list") {
        const reports = active.map((m) => statusReport(m, Date.now(), config));
        return { content: [{ type: "text", text: reports.join("\n\n") || "No commands running." }], details: undefined };
      }
      const m = pgid === undefined ? (active.length === 1 ? active[0] : undefined) : manager.get(pgid);
      if (!m) {
        const running = active.map((a) => a.pgid).join(", ") || "none";
        throw new Error(`${pgid === undefined ? "Pass a pgid" : `No command with PGID ${pgid}`}. Running: ${running}.`);
      }
      if (action === "kill") return result(finalReport(m, await manager.kill(m, "agent")), m);
      let exit = m.exited;
      if (action === "wait") exit = await manager.wait(m, clamp(seconds ?? config.waitSec, 1, config.maxWaitSec), signal);
      else if (exit) m.reported = true;
      return result(exit ? finalReport(m, exit) : statusReport(m, Date.now(), config), m);
    },
  });
}
