import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PluginThreadPanelProps } from "@get-bb/plugin-sdk/app";
import { cn } from "@/lib/utils";
import type { TreeResult } from "../contract";
import { Callout, PanelInput, PanelState, PanelToolbar, ToolbarButton } from "../kit";
import { filterFiles } from "../tree";
import { ScopePicker } from "./ScopePicker";
import { Stats, statsWidths } from "./Stats";
import { loadThreadView, saveThreadView } from "./threadView";
import { TreeView, type TreeController } from "./TreeView";
import { useDiffTree } from "./useDiffTree";
import { useRestoredScroll } from "./useRestoredScroll";
import { useStoredToggle } from "./useStoredToggle";

type Available = Extract<TreeResult, { outcome: "available" }>;
type NotAvailable = Exclude<TreeResult, Available>;

const OUTCOME_TITLE: Record<NotAvailable["outcome"], string> = {
  no_environment: "No environment",
  not_applicable: "Not a git repository",
  unavailable: "Changes unavailable",
};

function TruncationBanner({ count }: { count: number }) {
  return (
    <Callout tone="warning" className="mb-0">
      Showing the first {count} files; totals cover only these.
    </Callout>
  );
}

function FilterBar({
  query,
  setQuery,
  matches,
  totals,
  scrolled,
  controller,
}: {
  query: string;
  setQuery(query: string): void;
  matches: number | null;
  totals: Available["totals"];
  scrolled: boolean;
  controller: { current: TreeController | null };
}) {
  return (
    <div className={cn("flex h-9 shrink-0 items-center gap-2 border-b px-3", scrolled ? "border-border-hairline" : "border-transparent")}>
      <div className="relative min-w-0 flex-1">
        <PanelInput
          icon="Search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query !== "") {
              event.preventDefault();
              event.stopPropagation();
              setQuery("");
            } else if (event.key === "ArrowDown") {
              event.preventDefault();
              controller.current?.focusFirstRow();
            }
          }}
          placeholder={`Filter ${totals.files} ${totals.files === 1 ? "file" : "files"}`}
          aria-label="Filter files"
          className={query === "" ? undefined : "pr-10"}
        />
        {query === "" ? null : (
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs tabular-nums text-subtle-foreground">
            {matches}
          </span>
        )}
      </div>
      <Stats additions={totals.additions} deletions={totals.deletions} widths={statsWidths(totals.additions, totals.deletions)} className="pr-1.5" />
    </div>
  );
}

function AvailableView({
  threadId,
  result,
  wrap,
  split,
  controller,
}: {
  threadId: string;
  result: Available;
  wrap: boolean;
  split: boolean;
  controller: { current: TreeController | null };
}) {
  const [saved] = useState(() => loadThreadView(threadId));
  const [query, setQuery] = useState(saved.query);
  const [scrolled, setScrolled] = useState(saved.scrollTop > 0);
  const scroller = useRef<HTMLDivElement>(null);
  const restoring = useRestoredScroll(scroller, saved.scrollTop);
  useEffect(() => saveThreadView(threadId, { query }), [threadId, query]);
  if (result.files.length === 0) return <PanelState kind="empty" title="No changes" />;
  const matches = query.trim() === "" ? null : filterFiles(result.files, query).length;
  return (
    <>
      {result.truncated ? <TruncationBanner count={result.files.length} /> : null}
      <FilterBar query={query} setQuery={setQuery} matches={matches} totals={result.totals} scrolled={scrolled} controller={controller} />
      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-y-auto"
        onScroll={(event) => {
          const { scrollTop } = event.currentTarget;
          setScrolled(scrollTop > 0);
          if (!restoring.current) saveThreadView(threadId, { scrollTop });
        }}
      >
        <TreeView
          key={`${result.environmentId}:${JSON.stringify(result.scope)}`}
          threadId={threadId}
          environmentId={result.environmentId}
          scope={result.scope}
          mergeBaseRef={result.mergeBaseRef}
          files={result.files}
          query={query}
          wrap={wrap}
          split={split}
          controllerRef={controller}
        />
      </div>
    </>
  );
}

export function DiffTreePanel({ threadId }: PluginThreadPanelProps) {
  const { result, error, refreshing, refetch, setScope } = useDiffTree(threadId);
  const [wrap, toggleWrap] = useStoredToggle("difftree.wrapLines");
  const [split, toggleSplit] = useStoredToggle("difftree.splitView");
  const controller = useRef<TreeController | null>(null);

  let body: ReactNode;
  if (result === null && error !== null) {
    body = (
      <PanelState kind="error" onRetry={refetch}>
        Couldn't load the changes: {error}
      </PanelState>
    );
  } else if (result === null) {
    body = <PanelState kind="loading">Loading changes…</PanelState>;
  } else if (result.outcome === "available") {
    body = <AvailableView key={threadId} threadId={threadId} result={result} wrap={wrap} split={split} controller={controller} />;
  } else {
    body = (
      <PanelState kind="unavailable" title={OUTCOME_TITLE[result.outcome]}>
        {result.message}
      </PanelState>
    );
  }

  const scope = result?.scope ?? null;
  const available = result?.outcome === "available" ? result : null;
  const hasFiles = available !== null && available.files.length > 0;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelToolbar>
        {scope === null ? null : (
          <ScopePicker
            threadId={threadId}
            scope={scope}
            scopeIsDefault={available?.scopeIsDefault ?? null}
            mergeBaseRef={available?.mergeBaseRef ?? null}
            onChange={setScope}
          />
        )}
        {hasFiles ? (
          <>
            <ToolbarButton icon="ChevronsDown" label="Expand all" className="ml-auto" onClick={() => controller.current?.expandAll()} />
            <ToolbarButton icon="ChevronsUp" label="Collapse all" onClick={() => controller.current?.collapseAll()} />
          </>
        ) : null}
        <ToolbarButton icon="Columns2" label="Split diff view" pressed={split} onClick={toggleSplit} className={hasFiles ? undefined : "ml-auto"} />
        <ToolbarButton icon="TextWrap" label="Wrap long lines" pressed={wrap} onClick={toggleWrap} />
        <ToolbarButton icon="RotateCcw" label="Refresh" spinning={refreshing} onClick={refetch} />
      </PanelToolbar>
      {error !== null && result !== null ? (
        <Callout tone="error" onRetry={refetch}>
          Couldn't refresh: {error}
        </Callout>
      ) : null}
      {body}
    </div>
  );
}
