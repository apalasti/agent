import { Card, CardHeader, Hint, Row, RowButton, RowTitle } from "../../kit";
import type { EffortModel } from "./model";
import { TicketNumber } from "./TicketRow";
import type { Modifiers } from "./useLaunch";

export function BatchCard({
  slug,
  batch,
  busy,
  onOpenThread,
  onOrchestrate,
}: {
  slug: string;
  batch: EffortModel["batch"];
  busy: string | null;
  onOpenThread: (threadId: string) => void;
  onOrchestrate: (event: Modifiers) => void;
}) {
  if (batch.open.length === 0) return null;
  const { threadId } = batch;
  const action =
    threadId !== null ? (
      <RowButton aria-label={`Open ${slug} batch thread`} onClick={() => onOpenThread(threadId)}>
        Open
      </RowButton>
    ) : (
      <Hint label="Run every open issue as one batch. ⌘-click to stay here">
        <RowButton disabled={busy !== null} onClick={onOrchestrate}>
          {busy === `${slug}/orchestrate` ? "Starting…" : "Orchestrate"}
        </RowButton>
      </Hint>
    );
  return (
    <Card label={`${slug} issues`}>
      <CardHeader
        title={`${slug} issues`}
        aside={
          <>
            <span>{batch.open.length} open</span>
            {action}
          </>
        }
      />
      <ul className="mt-1">
        {batch.open.map((issue) => (
          <li key={issue.ref}>
            <Row inset={false}>
              <TicketNumber>{issue.number}</TicketNumber>
              <RowTitle title={issue.title}>{issue.title}</RowTitle>
            </Row>
          </li>
        ))}
      </ul>
    </Card>
  );
}
