import type { ReactNode } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { Hint, Mono, Row, RowButton, RowMenuTrigger, RowTitle, StatusDot, Tag } from "../../kit";
import type { TaskRow } from "./model";
import { STATE_STATUS } from "./tone";
import type { Modifiers } from "./useLaunch";

export function TicketNumber({ children }: { children: string }) {
  return <Mono className="w-5 shrink-0 tabular-nums text-subtle-foreground">{children}</Mono>;
}

export function TicketRow({
  row,
  busy,
  onOpenThread,
  onRun,
}: {
  row: TaskRow;
  busy: string | null;
  onOpenThread: (threadId: string) => void;
  onRun: (row: TaskRow, event: Modifiers) => void;
}) {
  const blockedHint = row.blockers.map((blocker) => `${blocker.number} ${blocker.title}`).join("\n");
  const claimed = row.state === "done" ? null : row.claimed || null;
  const hint = claimed ? `Claimed ${claimed}; running it takes the claim over` : row.state === "blocked" ? blockedHint : undefined;
  const tags = [
    row.type !== null ? <Tag key="type">{row.type}</Tag> : null,
    claimed ? <Tag key="claimed">claimed</Tag> : null,
    ...(row.state === "blocked"
      ? row.blockers.map((blocker) => (
          <Tag key={`blocker-${blocker.number}`} title={blocker.title} className="font-mono">
            {blocker.number}
          </Tag>
        ))
      : []),
  ].filter((tag) => tag !== null);
  const actions = rowActions(row, busy, onOpenThread, onRun);

  return (
    <li>
      <Row
        inset={false}
        leading={<StatusDot status={STATE_STATUS[row.state]} />}
        muted={row.state === "done"}
        meta={tags.length > 0 ? tags : undefined}
        actions={actions}
      >
        <TicketNumber>{row.number}</TicketNumber>
        <RowTitle className={cn(row.state === "blocked" && "text-muted-foreground")} title={hint ?? row.title}>
          {row.title}
        </RowTitle>
      </Row>
    </li>
  );
}

function rowActions(
  row: TaskRow,
  busy: string | null,
  onOpenThread: (threadId: string) => void,
  onRun: (row: TaskRow, event: Modifiers) => void,
): ReactNode {
  if (row.state === "done" || row.state === "blocked") return undefined;
  if (row.threadId === null) {
    return (
      <Hint label="⌘-click to start without leaving">
        <RowButton className="h-5.5" disabled={busy !== null} onClick={(event) => onRun(row, event)}>
          {busy === row.ref ? "Starting…" : "Run"}
        </RowButton>
      </Hint>
    );
  }
  const threadId = row.threadId;
  return (
    <>
      <RowButton className="h-5.5" onClick={() => onOpenThread(threadId)}>
        Open
      </RowButton>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <RowMenuTrigger label={`More for ${row.ref}`} disabled={busy !== null} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onRun(row, { metaKey: false, ctrlKey: false })}>
            <Icon name="RotateCcw" aria-hidden="true" />
            {busy === row.ref ? "Starting…" : "Run again"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
