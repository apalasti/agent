import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { type MenuEntry, RowMenu } from "./menus";

const REVEAL =
  "opacity-0 pointer-events-none group-hover/row:opacity-100 group-hover/row:pointer-events-auto group-focus-within/row:opacity-100 group-focus-within/row:pointer-events-auto group-has-[[data-state=open]]/row:opacity-100 group-has-[[data-state=open]]/row:pointer-events-auto pointer-coarse:opacity-100 pointer-coarse:pointer-events-auto";
const HIDE_ON_REVEAL =
  "group-hover/row:opacity-0 group-hover/row:pointer-events-none group-focus-within/row:opacity-0 group-focus-within/row:pointer-events-none group-has-[[data-state=open]]/row:opacity-0 group-has-[[data-state=open]]/row:pointer-events-none pointer-coarse:opacity-0 pointer-coarse:pointer-events-none";
const REVEAL_ON_HOVER =
  "opacity-0 pointer-events-none group-hover/row:opacity-100 group-hover/row:pointer-events-auto group-has-[[data-state=open]]/row:opacity-100 group-has-[[data-state=open]]/row:pointer-events-auto pointer-coarse:opacity-100 pointer-coarse:pointer-events-auto";
const HIDE_ON_HOVER =
  "group-hover/row:opacity-0 group-hover/row:pointer-events-none group-has-[[data-state=open]]/row:opacity-0 group-has-[[data-state=open]]/row:pointer-events-none pointer-coarse:opacity-0 pointer-coarse:pointer-events-none";

export function Leading({ children }: { children?: ReactNode }) {
  return <span className="flex size-3.5 shrink-0 items-center justify-center">{children}</span>;
}

/** Hover (and focus unless `reveal="hover"`) swaps meta for actions in one grid cell, so actions never cover the title. */
export function Trailing({ meta, actions, reveal = "hover-focus" }: { meta?: ReactNode; actions?: ReactNode; reveal?: "hover" | "hover-focus" }) {
  if (!meta && !actions) return null;
  return (
    <span className="grid shrink-0 items-center justify-items-end self-stretch">
      {meta ? (
        <span
          className={cn(
            "col-start-1 row-start-1 flex items-center gap-1.5 text-xs tabular-nums text-subtle-foreground",
            actions ? (reveal === "hover" ? HIDE_ON_HOVER : HIDE_ON_REVEAL) : null,
          )}
        >
          {meta}
        </span>
      ) : null}
      {actions ? (
        <span className={cn("relative col-start-1 row-start-1 flex items-center gap-0.5", meta ? (reveal === "hover" ? REVEAL_ON_HOVER : REVEAL) : null)}>
          {actions}
        </span>
      ) : null}
    </span>
  );
}

export function Row({
  leading,
  children,
  meta,
  actions,
  onClick,
  selected,
  muted,
  inset = true,
  className,
  title,
}: {
  leading?: ReactNode;
  children: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  onClick?: () => void;
  selected?: boolean;
  muted?: boolean;
  inset?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <div
      title={title}
      onClick={onClick}
      className={cn(
        "group/row relative flex h-6 min-w-0 items-center gap-2 rounded-md px-1.5 text-sm",
        inset ? "mx-1.5" : "-mx-1.5",
        (onClick || actions) && "hover:bg-state-hover",
        onClick && "cursor-pointer",
        selected && "bg-surface-selected hover:bg-surface-selected",
        muted ? "text-subtle-foreground" : "text-foreground",
        className,
      )}
    >
      {leading === undefined ? null : <Leading>{leading}</Leading>}
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
      <Trailing meta={meta} actions={actions} />
    </div>
  );
}

export function RowTitle({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn("min-w-0 flex-1 truncate", className)}>
      {children}
    </span>
  );
}

export const RowIconButton = forwardRef<
  HTMLButtonElement,
  { icon: string; label: string } & Omit<ComponentPropsWithoutRef<typeof Button>, "children">
>(({ icon, label, onClick, className, ...props }, ref) => (
  <Button
    ref={ref}
    type="button"
    variant="ghost"
    size="icon"
    aria-label={label}
    onClick={(event) => {
      event.stopPropagation();
      onClick?.(event);
    }}
    className={cn("size-5.5 shrink-0 text-muted-foreground [&_[data-icon-root]]:size-3.5", className)}
    {...props}
  >
    <Icon name={icon} aria-hidden />
  </Button>
));
RowIconButton.displayName = "RowIconButton";

export const RowMenuTrigger = forwardRef<HTMLButtonElement, { label: string } & Omit<ComponentPropsWithoutRef<typeof Button>, "children">>(
  ({ label, onClick, className, ...props }, ref) => (
    <Button
      ref={ref}
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.(event);
      }}
      className={cn(
        "size-5.5 shrink-0 text-subtle-foreground group-hover/row:text-foreground group-focus-within/row:text-foreground [&_[data-icon-root]]:size-3.5",
        className,
      )}
      {...props}
    >
      <Icon name="MoreHorizontal" aria-hidden />
    </Button>
  ),
);
RowMenuTrigger.displayName = "RowMenuTrigger";

export function RowMoreMenu({ label, entries }: { label: string; entries: readonly MenuEntry[] }) {
  return (
    <RowMenu label={label} entries={entries}>
      <RowMenuTrigger label={label} />
    </RowMenu>
  );
}

/** A whole row that is itself the control (disclosure, jump-to). */
export const ActionRow = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Button>>(({ className, ...props }, ref) => (
  <Button
    ref={ref}
    type="button"
    variant="ghost"
    className={cn(
      "mx-1.5 flex h-6 w-[calc(100%-0.75rem)] min-w-0 justify-start gap-2 rounded-md px-1.5 py-0 text-left text-sm font-normal text-foreground focus-visible:ring-inset [&_[data-icon-root]]:size-3.5",
      className,
    )}
    {...props}
  />
));
ActionRow.displayName = "ActionRow";

/** A row title that opens the row: its hit area stretches over the row, so the whole row is one keyboard stop. */
export function RowOpen({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="block w-full cursor-pointer truncate text-left outline-none after:absolute after:inset-0 focus-visible:after:ring-1 focus-visible:after:ring-inset focus-visible:after:ring-ring"
    >
      {children}
    </button>
  );
}

export function Chevron({ open, className }: { open: boolean; className?: string }) {
  return <Icon name="ChevronRight" aria-hidden className={cn("size-3.5 shrink-0 text-subtle-foreground", open && "rotate-90", className)} />;
}
