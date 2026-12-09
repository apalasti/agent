import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { buildPicker, findEfforts } from "./tickets.ts";

async function repoRoot(pi: ExtensionAPI, cwd: string): Promise<string> {
  const result = await pi.exec("git", ["rev-parse", "--show-toplevel"], { cwd, timeout: 5_000 });
  return result.code === 0 ? result.stdout.trim() : cwd;
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("wayfinder", {
    description: "Pick a frontier wayfinder ticket and put its /skill:wayfinder prompt in the editor",
    handler: async (args, ctx) => {
      const { choices, blocked } = buildPicker(findEfforts(await repoRoot(pi, ctx.cwd)), args?.trim() ?? "");
      // pi's select takes plain strings, so a blocked ticket cannot be shown as a row the user is unable to pick.
      const title = blocked === 0 ? "Pick a wayfinder ticket:" : `Pick a wayfinder ticket (${blocked} blocked, hidden):`;
      const selected = await ctx.ui.select(title, choices.map((c) => c.label));
      const choice = choices.find((c) => c.label === selected);
      if (!choice) return;
      ctx.ui.setEditorText(choice.prompt);
      ctx.ui.notify("Wayfinder prompt is in the editor. Press Enter to run it.", "info");
    },
  });
}
