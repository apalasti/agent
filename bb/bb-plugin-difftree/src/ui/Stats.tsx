import { cn } from "@/lib/utils";
import type { ChangeKind, ChangedFile } from "../contract";

const count = new Intl.NumberFormat("en-US");

export interface StatsWidths {
  additions: number;
  deletions: number;
}

/** Character widths that fit the largest `+a` and `−r` in the tree, so every row's numbers line up. */
export function statsWidths(additions: number, deletions: number): StatsWidths {
  return { additions: count.format(additions).length + 1, deletions: count.format(deletions).length + 1 };
}

export function Stats({
  additions,
  deletions,
  binary = false,
  widths,
  tone = "diff",
  className,
}: {
  additions: number;
  deletions: number;
  binary?: boolean;
  widths?: StatsWidths;
  tone?: "diff" | "muted";
  className?: string;
}) {
  if (binary) {
    return <span className={cn("shrink-0 whitespace-nowrap text-xs text-subtle-foreground", className)}>binary</span>;
  }
  return (
    <span className={cn("inline-flex shrink-0 gap-1.5 whitespace-nowrap text-xs tabular-nums", className)}>
      <span
        className={cn("text-right", tone === "muted" || additions === 0 ? "text-subtle-foreground" : "text-diff-added")}
        style={widths && { minWidth: `${widths.additions}ch` }}
      >
        +{count.format(additions)}
      </span>
      <span
        className={cn("text-right", tone === "muted" || deletions === 0 ? "text-subtle-foreground" : "text-diff-removed")}
        style={widths && { minWidth: `${widths.deletions}ch` }}
      >
        −{count.format(deletions)}
      </span>
    </span>
  );
}

const KIND: Record<ChangeKind, { letter: string; label: string; className: string }> = {
  added: { letter: "A", label: "Added", className: "text-diff-added" },
  deleted: { letter: "D", label: "Deleted", className: "text-diff-removed" },
  modified: { letter: "M", label: "Modified", className: "text-subtle-foreground" },
  renamed: { letter: "R", label: "Renamed", className: "text-file-accent" },
  copied: { letter: "C", label: "Copied", className: "text-file-accent" },
  type_changed: { letter: "T", label: "Type changed", className: "text-subtle-foreground" },
};

export function changeKindTitle(file: ChangedFile): string {
  if (file.untracked) return "Untracked: a new file git does not track yet";
  const { label } = KIND[file.changeKind];
  return file.previousPath === null ? label : `${label} from ${file.previousPath}`;
}

export function ChangeKindLetter({ file }: { file: ChangedFile }) {
  const kind = KIND[file.changeKind];
  return (
    <span
      className={cn("w-3.5 shrink-0 text-center font-mono text-xs", kind.className)}
      title={changeKindTitle(file)}
      data-change-kind={file.untracked ? "untracked" : file.changeKind}
    >
      {kind.letter}
    </span>
  );
}
