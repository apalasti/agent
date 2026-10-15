import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Category, Entry } from "../contract";
import { ActionRow, Chevron, formatTokens, Swatch } from "../kit";
import { CATEGORY_FILL, percent } from "./format";

type CategoryEntry = Category["entries"][number];

/** Every row shares these tracks so the swatch, name, token and share columns line up across lists. */
export const GRID = "grid grid-cols-[1.75rem_minmax(0,1fr)_3rem_2.5rem] items-center gap-x-2 [&_[data-icon-root]]:size-3";
export const STATIC_ROW = "mx-1.5 min-w-0 rounded-md px-1.5";
const LEGEND = `${GRID} h-5.5`;

export function Num({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return <span className={cn("text-right text-xs tabular-nums", strong ? "text-foreground" : "text-muted-foreground")}>{children}</span>;
}

function Detail({ detail }: { detail: string | null }) {
  if (detail === null || detail === "") return null;
  return (
    <span title={detail} className="min-w-0 truncate font-mono text-xs text-subtle-foreground">
      {detail}
    </span>
  );
}

function TurnRef({ entry, onSelectTurn }: { entry: Entry; onSelectTurn: (turnIndex: number) => void }) {
  if (entry.turnIndex === null) return null;
  const turnIndex = entry.turnIndex;
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={() => onSelectTurn(turnIndex)}
      aria-label={`Show turn ${turnIndex}`}
      className="ml-auto h-4.5 shrink-0 rounded-sm px-1 text-xs font-normal tabular-nums text-subtle-foreground"
    >
      #{turnIndex}
    </Button>
  );
}

function fullName(entry: Entry): string {
  return entry.detail ? `${entry.label} ${entry.detail}` : entry.label;
}

function EntryLine({
  entry,
  label,
  nested,
  onSelectTurn,
}: {
  entry: Entry;
  label: string | null;
  nested: boolean;
  onSelectTurn: (turnIndex: number) => void;
}) {
  return (
    <div className={cn(LEGEND, STATIC_ROW, "text-xs")} title={fullName(entry)} data-entry>
      <span className={cn("col-start-2 flex min-w-0 items-center gap-2", nested && "pl-3")}>
        {label === null ? null : <span className="min-w-0 max-w-1/2 shrink-0 truncate text-muted-foreground">{label}</span>}
        {label === null && !entry.detail ? (
          <span className="shrink-0 text-muted-foreground">{entry.label}</span>
        ) : (
          <Detail detail={entry.detail} />
        )}
        <TurnRef entry={entry} onSelectTurn={onSelectTurn} />
      </span>
      <Num>{formatTokens(entry.tokens)}</Num>
    </div>
  );
}

function EntryRow({ entry, onSelectTurn }: { entry: CategoryEntry; onSelectTurn: (turnIndex: number) => void }) {
  const [open, setOpen] = useState(false);
  if (entry.children.length === 0) return <EntryLine entry={entry} label={entry.label} nested={false} onSelectTurn={onSelectTurn} />;
  if (entry.children.length === 1) {
    const only = entry.children[0]!;
    return <EntryLine entry={{ ...only, tokens: entry.tokens }} label={entry.label} nested={false} onSelectTurn={onSelectTurn} />;
  }
  return (
    <div>
      <ActionRow aria-expanded={open} onClick={() => setOpen((value) => !value)} className={cn(LEGEND, "text-xs")}>
        <span className="flex justify-end">
          <Chevron open={open} />
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 max-w-1/2 shrink-0 truncate text-muted-foreground">{entry.label}</span>
          <Detail detail={entry.detail} />
        </span>
        <Num>{formatTokens(entry.tokens)}</Num>
        <Num>{entry.count}</Num>
      </ActionRow>
      {open ? (
        <div role="group" aria-label={`${entry.label} items`}>
          {entry.children.map((child) => (
            <EntryLine key={child.id} entry={child} label={null} nested onSelectTurn={onSelectTurn} />
          ))}
          {entry.count > entry.children.length ? (
            <div className={cn(LEGEND, STATIC_ROW, "text-xs text-subtle-foreground")}>
              <span className="col-start-2 pl-3">{entry.count - entry.children.length} more</span>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Used rows are shares of the used context; free and reserved space are shares of the window; deferred rows have none. */
export function shareOf(category: Category, used: number, contextWindow: number | null): string | null {
  if (category.kind === "used") return percent(category.tokens, used);
  if (category.kind === "deferred") return null;
  return percent(category.tokens, contextWindow);
}

const CATEGORY_HINT: Partial<Record<Category["id"], { short: string; full: string }>> = {
  unattributed: { short: "not itemized", full: "Counted by the provider but not traceable to any item in the session file" },
  reserved: { short: "kept free", full: "Reserved so automatic compaction has room to run" },
};

function categoryTitle(category: Category, share: string | null): string {
  const scope =
    category.kind === "deferred"
      ? "Not counted: loaded on demand"
      : share === null || category.kind === "used"
        ? null
        : `${share} of the window`;
  return [category.label, scope, CATEGORY_HINT[category.id]?.full].filter(Boolean).join("\n");
}

function CategoryRow({
  category,
  used,
  contextWindow,
  onSelectTurn,
}: {
  category: Category;
  used: number;
  contextWindow: number | null;
  onSelectTurn: (turnIndex: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const share = shareOf(category, used, contextWindow);
  const hint = CATEGORY_HINT[category.id];
  const expandable = category.entries.length > 0;
  const cells = (
    <>
      <span className="flex items-center gap-1.5">
        <span className="flex size-3 shrink-0 items-center justify-center">{expandable ? <Chevron open={open} /> : null}</span>
        <Swatch className={CATEGORY_FILL[category.id]} />
      </span>
      <span className="flex min-w-0 items-baseline gap-1.5">
        <span className="min-w-0 truncate text-foreground">{category.label}</span>
        {hint === undefined ? null : <span className="shrink-0 text-xs text-subtle-foreground">{hint.short}</span>}
      </span>
      <Num>{formatTokens(category.tokens)}</Num>
      <Num strong>{share ?? "—"}</Num>
    </>
  );
  return (
    <li title={categoryTitle(category, share)}>
      {expandable ? (
        <ActionRow aria-expanded={open} onClick={() => setOpen((value) => !value)} className={LEGEND}>
          {cells}
        </ActionRow>
      ) : (
        <div className={cn(LEGEND, STATIC_ROW, "text-sm")}>{cells}</div>
      )}
      {open ? (
        <div role="group" aria-label={`${category.label} entries`} className="pb-1">
          {category.entries.map((entry) => (
            <EntryRow key={entry.id} entry={entry} onSelectTurn={onSelectTurn} />
          ))}
        </div>
      ) : null}
    </li>
  );
}

export function Breakdown({
  categories,
  used,
  contextWindow,
  onSelectTurn,
}: {
  categories: readonly Category[];
  used: number;
  contextWindow: number | null;
  onSelectTurn: (turnIndex: number) => void;
}) {
  const counted = categories.filter((category) => category.kind !== "deferred" && category.tokens > 0);
  const deferred = categories.filter((category) => category.kind === "deferred" && category.tokens > 0);
  return (
    <div>
      <ul aria-label="Context categories">
        {counted.map((category) => (
          <CategoryRow key={category.id} category={category} used={used} contextWindow={contextWindow} onSelectTurn={onSelectTurn} />
        ))}
      </ul>
      {deferred.length === 0 ? null : (
        <ul aria-label="Available on demand">
          {deferred.map((category) => (
            <CategoryRow key={category.id} category={category} used={used} contextWindow={null} onSelectTurn={onSelectTurn} />
          ))}
        </ul>
      )}
    </div>
  );
}
