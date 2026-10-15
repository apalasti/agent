import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export type Status = "running" | "ready" | "done" | "warning" | "failed" | "idle";

export const STATUS: Record<Status, { glyph: string | null; tone: string; dot: string }> = {
  running: { glyph: "Loading", tone: "text-muted-foreground", dot: "bg-file-accent" },
  ready: { glyph: "Circle", tone: "text-diff-added", dot: "bg-success" },
  done: { glyph: "CircleCheck", tone: "text-muted-foreground", dot: "bg-subtle-foreground" },
  warning: { glyph: "AlertTriangle", tone: "text-warning-text", dot: "bg-warning" },
  failed: { glyph: "CircleX", tone: "text-destructive-text", dot: "bg-destructive" },
  idle: { glyph: "CircleQuestion", tone: "text-subtle-foreground", dot: "border border-subtle-foreground" },
};

export function Spinner({ label, className }: { label?: string; className?: string }) {
  const icon = <Icon name="Loading" aria-hidden className={cn("size-3.5 shrink-0 animate-spin motion-reduce:animate-none", className)} />;
  if (!label) return icon;
  return (
    <span role="img" aria-label={label} className="pointer-events-none inline-flex shrink-0">
      {icon}
    </span>
  );
}

export function StatusGlyph({ status, className }: { status: Status; className?: string }) {
  const { glyph, tone } = STATUS[status];
  if (status === "running") return <Spinner className={cn(tone, className)} />;
  if (glyph === null) return null;
  return <Icon name={glyph} aria-hidden className={cn("size-3.5 shrink-0", tone, className)} />;
}

export function StatusDot({ status, label, className }: { status: Status; label?: string; className?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("size-1.5 shrink-0 rounded-full", STATUS[status].dot, className)}
    />
  );
}

/** `glyph={false}` drops the icon for every status but running, whose spinner is what tells it apart from done. */
export function StatusWord({ status, children, glyph = true }: { status: Status; children: ReactNode; glyph?: boolean }) {
  return (
    <span className={cn("inline-flex items-baseline gap-1 whitespace-nowrap", STATUS[status].tone)}>
      {glyph || status === "running" ? <StatusGlyph status={status} className={cn("self-center", !glyph && "size-3")} /> : null}
      <span>{children}</span>
    </span>
  );
}
