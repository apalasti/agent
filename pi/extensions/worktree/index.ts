/**
 * worktree — /worktree [--branch <name>] [--from <ref>] <prompt>
 *
 * Creates a git worktree (via `git gtr` when the repo has a .gtrconfig, plain
 * `git worktree add` otherwise) on a branch named from the prompt, switches
 * this pi into a new session rooted there with the current model and thinking
 * level, and sends the prompt. Without a prompt an editor opens to write one.
 */

import { SessionManager, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { branchNameFromPrompt } from "./branch-name.ts";

const HANDOFF = "worktree-handoff";

interface Handoff {
  provider?: string;
  modelId?: string;
  thinkingLevel: ReturnType<ExtensionAPI["getThinkingLevel"]>;
}

const USAGE = "Usage: /worktree [--branch <name>] [--from <ref>] <prompt>";

interface Args {
  branch?: string;
  prompt: string;
  from?: string;
}

function parseArgs(raw: string): Args {
  const tokens = raw.trim().split(/(\s+)/);
  const args: Args = { prompt: "" };
  const rest: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const flag = tokens[i] === "--branch" ? "branch" : tokens[i] === "--from" ? "from" : undefined;
    if (flag && tokens[i + 2]) {
      args[flag] = tokens[i + 2];
      i += 3;
    } else rest.push(tokens[i]);
  }
  args.prompt = rest.join("").trim();
  return args;
}

async function git(pi: ExtensionAPI, cwd: string, args: string[]) {
  const res = await pi.exec("git", args, { cwd });
  if (res.code !== 0) throw new Error(`git ${args.join(" ")} failed:\n${(res.stderr || res.stdout).trim()}`);
  return res.stdout.trim();
}

async function hasGtr(pi: ExtensionAPI, repoRoot: string) {
  if (!existsSync(join(repoRoot, ".gtrconfig"))) return false;
  return (await pi.exec("git", ["gtr", "version"], { cwd: repoRoot })).code === 0;
}

/** Fetches `ref` from its remote when it names a remote-tracking branch such as `origin/main`. */
async function fetchRef(pi: ExtensionAPI, repoRoot: string, ref: string) {
  const remotes = (await git(pi, repoRoot, ["remote"])).split("\n").filter(Boolean);
  const remote = remotes
    .filter((r) => ref.startsWith(`${r}/`))
    .sort((a, b) => b.length - a.length)[0];
  if (remote) await git(pi, repoRoot, ["fetch", remote, ref.slice(remote.length + 1)]);
}

async function branchExists(pi: ExtensionAPI, repoRoot: string, branch: string) {
  return (await pi.exec("git", ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`], { cwd: repoRoot })).code === 0;
}

async function uniqueBranch(pi: ExtensionAPI, repoRoot: string, base: string) {
  let branch = base;
  for (let n = 2; await branchExists(pi, repoRoot, branch); n++) branch = `${base}-${n}`;
  return branch;
}

async function createWorktree(pi: ExtensionAPI, repoRoot: string, branch: string, from?: string) {
  if (await hasGtr(pi, repoRoot)) {
    await git(pi, repoRoot, ["gtr", "new", branch, ...(from ? ["--from", from] : []), "--yes"]);
    return git(pi, repoRoot, ["gtr", "go", branch]);
  }
  const dest = join(dirname(repoRoot), `${basename(repoRoot)}-worktrees`, branch.replace(/\//g, "-"));
  await git(pi, repoRoot, ["worktree", "add", "-b", branch, dest, from ?? "HEAD"]);
  return dest;
}

/** Writes an empty session file for `cwd` carrying the model and thinking level to apply on start. */
function seedSession(cwd: string, handoff: Handoff) {
  const sm = SessionManager.create(cwd);
  sm.appendCustomEntry(HANDOFF, handoff);
  const file = sm.getSessionFile()!;
  // SessionManager only writes the file (and creates its directory) once a message exists; switchSession needs it on disk now.
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, [sm.getHeader(), ...sm.getEntries()].map((e) => JSON.stringify(e)).join("\n") + "\n");
  return file;
}

export default function (pi: ExtensionAPI) {
  // pi restores model and thinking level only for sessions that already have messages.
  pi.on("session_start", async (_event, ctx) => {
    const branch = ctx.sessionManager.getBranch();
    if (branch.some((e) => e.type === "message")) return;
    const entry = branch.find((e) => e.type === "custom" && e.customType === HANDOFF);
    if (!entry || entry.type !== "custom") return;
    const { provider, modelId, thinkingLevel } = entry.data as Handoff;
    const model = provider && modelId ? ctx.modelRegistry.find(provider, modelId) : undefined;
    if (model) await pi.setModel(model);
    pi.setThinkingLevel(thinkingLevel);
  });

  pi.registerCommand("worktree", {
    description: "Create a git worktree named from the prompt and continue there: [--branch <name>] [--from <ref>] <prompt>",
    handler: async (raw, ctx) => {
      const args = parseArgs(raw);
      if (!args.prompt) {
        args.prompt = (await ctx.ui.editor("Prompt for the new worktree"))?.trim() ?? "";
        if (!args.prompt) {
          ctx.ui.notify(`Empty prompt, aborting. ${USAGE}`, "warning");
          return;
        }
      }

      const handoff: Handoff = {
        provider: ctx.model?.provider,
        modelId: ctx.model?.id,
        thinkingLevel: pi.getThinkingLevel(),
      };
      let dest: string;
      // A widget rather than setStatus: footers like pi-statusline hide extension statuses by default.
      const started = Date.now();
      let step = "naming branch…";
      const render = () => {
        const elapsed = Math.round((Date.now() - started) / 1000);
        ctx.ui.setWidget("worktree", [ctx.ui.theme.fg("accent", `⏳ /worktree: ${step} ${elapsed}s`)]);
      };
      const progress = (text: string) => {
        step = text;
        render();
      };
      render();
      const ticker = setInterval(render, 1000);
      try {
        const repoRoot = await git(pi, ctx.cwd, ["rev-parse", "--show-toplevel"]);
        const branch = await uniqueBranch(pi, repoRoot, args.branch ?? (await branchNameFromPrompt(args.prompt, ctx)));
        if (args.from) {
          progress(`fetching ${args.from}…`);
          await fetchRef(pi, repoRoot, args.from).catch((err: Error) =>
            ctx.ui.notify(`Fetch failed, using local ${args.from}:\n${err.message}`, "warning"),
          );
        }
        progress(`creating worktree ${branch} (runs setup hooks, can take a while)…`);
        dest = await createWorktree(pi, repoRoot, branch, args.from);
      } catch (err) {
        ctx.ui.notify((err as Error).message, "error");
        return;
      } finally {
        clearInterval(ticker);
        ctx.ui.setWidget("worktree", undefined);
      }

      const prompt = args.prompt;
      await ctx.waitForIdle();
      const previousCwd = process.cwd();
      // Some tool overrides (pi-claude-code-ui's bash) bind process.cwd() at load instead of the session cwd.
      process.chdir(dest);
      const { cancelled } = await ctx.switchSession(seedSession(dest, handoff), {
        withSession: (next) => next.sendUserMessage(prompt),
      });
      if (cancelled) process.chdir(previousCwd);
    },
  });
}
