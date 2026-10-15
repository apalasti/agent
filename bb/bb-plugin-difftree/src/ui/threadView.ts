import { z } from "zod";

const STORAGE_KEY = "difftree.threadViews";
const KEPT_THREADS = 50;

const threadViewSchema = z.object({
  /** Folders as the user left them; null while the tree still opens folders by itself. */
  expanded: z.array(z.string()).nullable().catch(null),
  openPatches: z.array(z.string()).catch([]),
  query: z.string().catch(""),
  scrollTop: z.number().catch(0),
  savedAt: z.number().catch(0),
});

export type ThreadView = Omit<z.infer<typeof threadViewSchema>, "savedAt">;

const EMPTY: ThreadView = { expanded: null, openPatches: [], query: "", scrollTop: 0 };

type Stored = Record<string, z.infer<typeof threadViewSchema>>;

function readAll(): Stored {
  try {
    const parsed = z.record(z.string(), threadViewSchema).safeParse(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}"));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

/** How the thread's panel was left, or the untouched view for a thread not seen before. */
export function loadThreadView(threadId: string): ThreadView {
  const { savedAt: _, ...view } = readAll()[threadId] ?? { ...EMPTY, savedAt: 0 };
  return view;
}

export function saveThreadView(threadId: string, change: Partial<ThreadView>): void {
  const all = readAll();
  all[threadId] = { ...EMPTY, ...all[threadId], ...change, savedAt: Date.now() };
  const kept = Object.entries(all)
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, KEPT_THREADS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // storage unavailable: the view lasts until the panel closes
  }
}
