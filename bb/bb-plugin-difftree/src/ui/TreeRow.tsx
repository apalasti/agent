import type { KeyboardEvent, Ref } from "react";
import { cn } from "@/lib/utils";
import { Chevron, Hint, RowIconButton, Trailing } from "../kit";
import type { TreeNode } from "../tree";
import { ChangeKindLetter, Stats, type StatsWidths } from "./Stats";

const INSET_PX = 6;
const INDENT_PX = 12;
const GUIDE_OFFSET_PX = 7;

export interface TreeRowProps {
  node: TreeNode;
  depth: number;
  /** Folder: its children are shown. File: its patch is shown. */
  open: boolean;
  focusable: boolean;
  widths: StatsWidths;
  rowRef: Ref<HTMLDivElement>;
  onToggle(): void;
  onFocus(): void;
  onKeyDown(event: KeyboardEvent<HTMLDivElement>): void;
  /** Null when the file cannot be opened (deleted, or a folder). */
  onOpenFile: (() => void) | null;
}

function folderOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/") + 1);
}

export function TreeRow({ node, depth, open, focusable, widths, rowRef, onToggle, onFocus, onKeyDown, onOpenFile }: TreeRowProps) {
  const isDir = node.kind === "dir";
  const header = !isDir && open;
  const start = (header ? 2 * INSET_PX : INSET_PX) + depth * INDENT_PX;
  const detail =
    node.kind === "file" && node.file.previousPath !== null
      ? { text: `← ${node.file.previousPath}`, title: `Renamed from ${node.file.previousPath}` }
      : header
        ? { text: folderOf(node.path), title: undefined }
        : null;
  return (
    <div
      ref={rowRef}
      role="treeitem"
      aria-level={depth + 1}
      aria-expanded={isDir ? open : undefined}
      aria-selected={isDir ? undefined : open}
      tabIndex={focusable ? 0 : -1}
      data-path={node.path}
      onClick={onToggle}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      className={cn(
        "group/row relative flex min-w-0 cursor-pointer select-none items-center gap-1.5 text-sm outline-none",
        "focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
        header
          ? "sticky top-0 z-10 h-6 border-b border-border-hairline bg-sidebar pr-3 before:pointer-events-none before:absolute before:inset-0 before:-z-10 hover:before:bg-state-hover"
          : "mx-1.5 h-6 rounded-md pr-1.5 hover:bg-state-hover",
      )}
      style={{ paddingLeft: start }}
    >
      {Array.from({ length: depth }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="absolute inset-y-0 w-px bg-border-hairline"
          style={{ left: start - (depth - i) * INDENT_PX + GUIDE_OFFSET_PX }}
        />
      ))}
      {isDir ? <Chevron open={open} /> : <ChangeKindLetter file={node.file} />}
      <span
        className={cn("min-w-0 shrink truncate", isDir ? "text-muted-foreground" : "text-foreground")}
        title={isDir ? `${node.path}/ (${node.fileCount} ${node.fileCount === 1 ? "file" : "files"})` : node.path}
      >
        {node.name}
        {isDir ? <span className="text-subtle-foreground">/</span> : null}
      </span>
      {detail === null ? null : (
        <span className="min-w-0 shrink-[2] truncate text-xs text-subtle-foreground" title={detail.title}>
          {detail.text}
        </span>
      )}
      <span className="ml-auto flex shrink-0 items-center pl-1">
        <Trailing
          meta={
            <Stats
              additions={node.additions}
              deletions={node.deletions}
              binary={node.kind === "file" && node.file.binary}
              widths={widths}
              tone={isDir ? "muted" : "diff"}
            />
          }
          actions={onOpenFile === null ? undefined : <OpenFileButton path={node.path} onOpen={onOpenFile} />}
          reveal="hover"
        />
      </span>
    </div>
  );
}

/** Kept out of the tab order: the tree has one tab stop and opens files with `o`. */
function OpenFileButton({ path, onOpen }: { path: string; onOpen(): void }) {
  return (
    <Hint label="Open file">
      <RowIconButton icon="ExternalLink" label={`Open ${path}`} tabIndex={-1} onClick={onOpen} />
    </Hint>
  );
}
