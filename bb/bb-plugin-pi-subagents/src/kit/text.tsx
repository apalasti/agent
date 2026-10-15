import type { ReactNode } from "react";
import { Markdown } from "@get-bb/plugin-sdk/app";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Chevron } from "./rows";

export function SectionLabel({
  children,
  aside,
  inset = true,
  className,
}: {
  children: ReactNode;
  aside?: ReactNode;
  inset?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline gap-2 text-xs font-medium text-muted-foreground",
        inset ? "px-3 pb-1 pt-3" : "pb-1",
        className,
      )}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {aside === undefined || aside === null ? null : (
        <span className="shrink-0 text-xs font-normal tabular-nums text-subtle-foreground">{aside}</span>
      )}
    </div>
  );
}

export function Tag({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-sm bg-foreground/7 px-1.5 py-0.5 text-2xs leading-none tabular-nums text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Mono({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn("font-mono text-xs", className)}>
      {children}
    </span>
  );
}

export function LinkButton({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <Button type="button" variant="link" onClick={onClick} className={cn("h-auto p-0 text-xs font-normal text-file-accent", className)}>
      {children}
    </Button>
  );
}

export function Dot({ className }: { className?: string }) {
  return <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", className)} />;
}

/** A section label that collapses its section; the chevron follows the label, as in Claude's "Ran 3 commands ›". */
export function CollapsibleLabel({
  children,
  aside,
  open,
  onToggle,
  inset = true,
  className,
}: {
  children: ReactNode;
  aside?: ReactNode;
  open: boolean;
  onToggle: () => void;
  inset?: boolean;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      aria-expanded={open}
      onClick={onToggle}
      className={cn(
        "flex h-auto w-full items-center justify-start gap-1 rounded-none py-0 pb-1 text-xs font-medium text-muted-foreground hover:bg-transparent hover:text-foreground",
        inset ? "px-3 pt-3" : "px-0 pt-0",
        className,
      )}
    >
      <span className="min-w-0 truncate text-left">{children}</span>
      <Chevron open={open} className="size-3" />
      <span className="flex-1" />
      {aside === undefined || aside === null ? null : <span className="shrink-0 text-xs font-normal tabular-nums text-subtle-foreground">{aside}</span>}
    </Button>
  );
}

/** Details as words with space between them, never `·`; no tabular-nums on the line, since Inter's tnum also widens hyphens. */
export function Words({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-muted-foreground [&>*]:max-w-full [&>*]:truncate", className)}>{children}</p>;
}

export function Swatch({ className }: { className?: string }) {
  return <span aria-hidden className={cn("size-2.5 shrink-0 rounded-xs", className)} />;
}

const PROSE =
  "min-w-0 [&_h1]:mb-1 [&_h1]:mt-3 [&_h1]:font-semibold [&_h2]:mb-1 [&_h2]:mt-3 [&_h2]:font-semibold [&_h3]:mb-1 [&_h3]:mt-2.5 [&_h3]:font-semibold [&_h4]:mb-1 [&_h4]:mt-2.5 [&_h4]:font-semibold [&_p]:mb-1.5 [&_ul]:mb-1.5 [&_ul]:pl-4 [&_ol]:mb-1.5 [&_ol]:pl-4 [&_li]:mb-0.5 [&_pre]:my-1.5 [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-px";
const PROSE_SIZE = {
  sm: "[&_h1]:text-sm [&_h2]:text-sm [&_h3]:text-sm [&_h4]:text-sm",
  xs: "[&_h1]:text-xs [&_h2]:text-xs [&_h3]:text-xs [&_h4]:text-xs",
};

/** bb's Markdown at panel density: headings no larger than the body, tight paragraph and list gaps. */
export function Prose({ content, size = "sm", className }: { content: string; size?: "sm" | "xs"; className?: string }) {
  return (
    <div className={cn(PROSE, PROSE_SIZE[size], className)}>
      <Markdown content={content} className={size === "xs" ? "text-xs" : "text-sm"} />
    </div>
  );
}
