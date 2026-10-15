import type { CategoryId, ContextWindow, Segment } from "../contract";
import { formatTokens } from "../kit";

export function percent(n: number, total: number | null): string | null {
  if (total === null || total <= 0) return null;
  const value = (n / total) * 100;
  if (value > 0 && value < 1) return "<1%";
  return `${Math.round(value)}%`;
}

export type Tone = "muted" | "warn" | "danger";

export const WARN_AT = 0.6;
export const DANGER_AT = 0.85;

export function toneFor(used: number | null, limit: number | null): Tone {
  if (used === null || limit === null || limit <= 0) return "muted";
  const ratio = used / limit;
  if (ratio >= DANGER_AT) return "danger";
  if (ratio >= WARN_AT) return "warn";
  return "muted";
}

export const TONE_TEXT: Record<Tone, string> = {
  muted: "text-muted-foreground",
  warn: "text-warning-text",
  danger: "text-destructive-text",
};

/** Bars fill against the usable limit: autocompact fires before the window is full. */
export function usableLimit(window: Pick<ContextWindow, "autoCompactAt" | "contextWindow">): number | null {
  return window.autoCompactAt ?? window.contextWindow;
}

export const CATEGORY_FILL: Record<CategoryId, string> = {
  system: "bg-foreground/55",
  tools: "bg-warning",
  memory: "bg-foreground/40",
  skills: "bg-attention",
  user: "bg-pr-merged",
  assistant: "bg-success",
  thinking: "bg-success/70",
  toolCalls: "bg-file-accent/70",
  toolResults: "bg-file-accent",
  summary: "bg-pr-merged/70",
  other: "bg-foreground/30",
  unattributed: "bg-foreground/30",
  reserved: "bg-foreground/20",
  free: "bg-muted",
  deferred: "bg-foreground/20",
};

export function usedTotal(window: ContextWindow, segments: readonly Segment[]): number {
  return window.usedTokens ?? segments.filter((s) => s.id !== "reserved").reduce((sum, s) => sum + s.tokens, 0);
}

/** `27.2k / 200k (14%)`, with a leading `≈` when the plugin estimated the total. */
export function usageLabel(window: ContextWindow, used: number): string {
  const approx = window.basis === "estimated" ? "≈" : "";
  const parts = [`${approx}${formatTokens(used)}`];
  if (window.contextWindow !== null) parts.push(` / ${formatTokens(window.contextWindow)}`);
  const share = percent(used, window.contextWindow);
  return share === null ? parts.join("") : `${parts.join("")} (${share})`;
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

const BUSY = new Set(["active", "starting", "stopping", "pending"]);

export function isBusy(threadStatus: string): boolean {
  return BUSY.has(threadStatus);
}
