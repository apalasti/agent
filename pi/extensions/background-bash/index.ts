/** Runs every `bash` call itself and hands the owner of `bash` a follower: a command still running at its timeout keeps running, and the agent waits, peeks or kills it with `bash_process` (env: PI_BG_HANDOFF_SEC, PI_BG_WAIT_SEC, PI_BG_CEILING_SEC). */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { loadConfig } from "./config.ts";
import { registerInterception } from "./intercept.ts";
import { ProcessManager, type Managed } from "./process-manager.ts";
import { finalReport, statusReport } from "./report.ts";
import { registerProcessTool } from "./tools.ts";

const CUSTOM_TYPE = "background-bash";

export default function (pi: ExtensionAPI): void {
  const config = loadConfig();

  function followUp(content: string, processes: Managed[]) {
    pi.sendMessage(
      { customType: CUSTOM_TYPE, content, display: true, details: { pgids: processes.map((m) => m.pgid) } },
      { triggerTurn: true, deliverAs: "followUp" },
    );
  }

  const manager = new ProcessManager(config, {
    onBackgroundExit: (m) => followUp(`Background command finished (PGID ${m.pgid}).\n${finalReport(m, m.exited!)}`, [m]),
    onCeiling: (m) => followUp(`Background command reached the ${config.ceilingSec}s ceiling and was killed (PGID ${m.pgid}).\n${finalReport(m, m.exited!)}`, [m]),
  });

  registerInterception(pi, manager, config);
  registerProcessTool(pi, manager, config);

  pi.on("session_start", async (_event, ctx) => {
    await manager.initialize(ctx.sessionManager.getSessionId());
  });

  pi.on("session_shutdown", async () => {
    await manager.shutdown();
  });

  pi.on("agent_settled", (event) => {
    if (event.aborted) return;
    const due = manager.active().filter((m) => m.background && m.waiting === 0 && m.nudges < config.maxNudges);
    if (due.length === 0) return;
    for (const m of due) m.nudges++;
    const now = Date.now();
    followUp(
      [
        "These commands are still running in the background and their results would be lost if you stop now. Wait for them with bash_process, or kill them if they are no longer needed.",
        ...due.map((m) => statusReport(m, now, config)),
      ].join("\n\n"),
      due,
    );
  });

  pi.registerCommand("bg", {
    description: "Background bash commands: list, or kill <pgid>",
    getArgumentCompletions: (prefix) =>
      manager
        .active()
        .map((m) => `kill ${m.pgid}`)
        .filter((value) => value.startsWith(prefix.trim()))
        .map((value) => ({ value, label: value })),
    handler: async (args, ctx) => {
      const [action, pgid] = args.trim().split(/\s+/);
      if (!action) {
        const now = Date.now();
        const reports = manager.active().map((m) => statusReport(m, now, config));
        ctx.ui.notify(reports.join("\n\n") || "No background commands running.", "info");
        return;
      }
      const m = action === "kill" ? manager.get(Number(pgid)) : undefined;
      if (!m || m.exited) {
        ctx.ui.notify(action === "kill" ? `No running command with PGID ${pgid}.` : "Usage: /bg [kill <pgid>]", "warning");
        return;
      }
      ctx.ui.notify(finalReport(m, await manager.kill(m, "agent")), "info");
    },
  });
}
