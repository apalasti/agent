import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface Ticket {
  path: string;
  number: number;
  title: string;
  type: string;
  status: string;
  blockedBy: number[];
}

export interface Effort {
  slug: string;
  mapPath: string;
  tickets: Ticket[];
}

export interface Choice {
  label: string;
  prompt: string;
}

export interface Picker {
  choices: Choice[];
  blocked: number;
}

function field(head: string, name: string): string | undefined {
  const match = head.match(new RegExp(`^\\**${name}:?\\**:?\\s*(.*)$`, "im"));
  return match?.[1]?.trim();
}

export function parseTicket(path: string, content: string): Ticket | undefined {
  const file = path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/, "");
  // Only the lines above the first section, so a `Status:` quoted in the body is not read as the ticket's.
  const head = content.split(/^## /m)[0] ?? "";
  // Sessions also leave notes such as `NN-critique.md` here; with no `Type:` line they are not tickets.
  const type = field(head, "Type")?.toLowerCase();
  if (!type) return undefined;
  return {
    path,
    number: Number.parseInt(file, 10),
    title: content.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? file,
    type,
    status: field(head, "Status")?.toLowerCase() ?? "open",
    blockedBy: (field(head, "Blocked by")?.match(/\d+/g) ?? []).map(Number),
  };
}

export function partition(effort: Effort): { frontier: Ticket[]; blocked: Ticket[] } {
  // Two tickets can share a number; a blocker on that number clears only when all of them are resolved.
  const resolved = (n: number) => {
    const same = effort.tickets.filter((t) => t.number === n);
    return same.length > 0 && same.every((t) => t.status === "resolved");
  };
  const unblocked = (t: Ticket) => t.blockedBy.every(resolved);
  // `closed` is how a session marks a ticket ruled out of scope; the tracker defines no state for it.
  const open = effort.tickets.filter((t) => t.status !== "resolved" && t.status !== "closed");
  return { frontier: open.filter(unblocked), blocked: open.filter((t) => !unblocked(t)) };
}

function entries(dir: string) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

export function findEfforts(root: string): Effort[] {
  const efforts: Effort[] = [];
  const dirs = entries(join(root, ".scratch"))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b));
  for (const slug of dirs) {
    const rel = `.scratch/${slug}`;
    const inside = entries(join(root, rel));
    // Matched by listing, not existsSync: on macOS `map.md` also finds an old pi effort's `MAP.md`.
    if (!inside.some((e) => e.isFile() && e.name === "map.md")) continue;
    // Other skills (bug-hunt) also write `.scratch/<x>/map.md`; only a map with tickets is a wayfinder effort.
    if (!inside.some((e) => e.isDirectory() && e.name === "wayfinder")) continue;
    const files = entries(join(root, rel, "wayfinder"))
      .filter((e) => e.isFile() && e.name.endsWith(".md"))
      .map((e) => e.name)
      .sort();
    if (files.length === 0) continue;
    const tickets = files.flatMap((name) => {
      const path = `${rel}/wayfinder/${name}`;
      return parseTicket(path, readFileSync(join(root, path), "utf8")) ?? [];
    });
    if (tickets.length === 0) continue;
    efforts.push({ slug, mapPath: `${rel}/map.md`, tickets });
  }
  return efforts;
}

function withArgs(prompt: string, args: string): string {
  return args ? `${prompt}\n\n${args}` : prompt;
}

function effortChoices(effort: Effort, args: string): Choice[] {
  const { frontier, blocked } = partition(effort);
  const ticketChoice = (t: Ticket): Choice => ({
    label: `${effort.slug} / #${t.number} ${t.type}${t.status === "claimed" ? ", claimed" : ""}: ${t.title}`,
    prompt: withArgs(`/skill:wayfinder ${effort.mapPath}, ticket ${t.path}`, args),
  });

  const decisions = frontier.filter((t) => t.type !== "research");
  const research = frontier.filter((t) => t.type === "research");
  const choices = decisions.filter((t) => t.status !== "claimed").map(ticketChoice);

  if (research.length > 0) {
    const s = research.length === 1 ? "" : "s";
    choices.push({
      label: `${effort.slug} / ${research.map((t) => `#${t.number}`).join(" ")} research question${s}, run together`,
      prompt: withArgs(
        `/skill:wayfinder ${effort.mapPath}, research ticket${s} ${research.map((t) => t.path).join(", ")}: resolve each with its own research subagent, in parallel.`,
        args,
      ),
    });
  }
  choices.push(...decisions.filter((t) => t.status === "claimed").map(ticketChoice));

  if (frontier.length === 0 && blocked.length === 0) {
    choices.push({
      label: `${effort.slug} / Hand off to /skill:to-spec`,
      prompt: withArgs(`/skill:to-spec ${effort.mapPath}`, args),
    });
  }
  return choices;
}

export const CHART_LABEL = "Chart a new map";

export function buildPicker(efforts: Effort[], args: string): Picker {
  return {
    choices: [
      ...efforts.flatMap((e) => effortChoices(e, args)),
      { label: CHART_LABEL, prompt: `/skill:wayfinder ${args}` },
    ],
    blocked: efforts.reduce((sum, e) => sum + partition(e).blocked.length, 0),
  };
}
