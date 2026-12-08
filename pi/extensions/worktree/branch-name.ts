import type { Message } from "@earendil-works/pi-ai";
import type { ExtensionContext } from "@earendil-works/pi-coding-agent";

const NAMING_MODEL = { provider: "ollama-cloud", id: "glm-5.3-flash" };
const MAX_LENGTH = 40;

const SYSTEM_PROMPT = `You name git branches. Given a task description, reply with one short kebab-case branch name (2-5 words, lowercase ASCII letters, digits and hyphens, no prefix like feature/). Reply with the name only.`;

export function slugify(text: string) {
  const slug = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= MAX_LENGTH) return slug;
  const cut = slug.slice(0, MAX_LENGTH);
  return cut.includes("-") ? cut.slice(0, cut.lastIndexOf("-")) : cut;
}

/** First few words of the prompt; used when the model call fails. */
export function heuristicBranchName(prompt: string) {
  return slugify(prompt.split(/\s+/).slice(0, 5).join(" ")) || "task";
}

export async function branchNameFromPrompt(prompt: string, ctx: ExtensionContext): Promise<string> {
  const model = ctx.modelRegistry.find(NAMING_MODEL.provider, NAMING_MODEL.id) ?? ctx.model;
  if (!model || !ctx.modelRegistry.hasConfiguredAuth(model)) return heuristicBranchName(prompt);

  const message: Message = { role: "user", content: [{ type: "text", text: prompt.slice(0, 4000) }], timestamp: Date.now() };
  try {
    const response = await ctx.modelRegistry
      .streamSimple(
        model,
        { systemPrompt: SYSTEM_PROMPT, messages: [message] },
        // GLM leaks its thinking into the reply when reasoning is disabled.
        { reasoning: "low", signal: AbortSignal.timeout(20_000) },
      )
      .result();
    if (response.stopReason === "error" || response.stopReason === "aborted") return heuristicBranchName(prompt);
    const text = response.content
      .filter((c): c is { type: "text"; text: string } => c.type === "text")
      .map((c) => c.text)
      .join(" ");
    return slugify(text.trim().split(/\s+/).pop() ?? "") || heuristicBranchName(prompt);
  } catch {
    return heuristicBranchName(prompt);
  }
}
