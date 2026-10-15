import { Card, CardHeader, CardSection, CardText, CollapsibleLabel, Ticks } from "../../kit";
import type { EffortModel, TaskRow, TaskState } from "./model";
import { STATE_LABEL, STATE_STATUS } from "./tone";
import { TicketRow } from "./TicketRow";
import type { Modifiers } from "./useLaunch";

const GROUPS: readonly TaskState[] = ["running", "ready", "blocked", "done"];
const PROGRESS_ORDER: readonly TaskState[] = ["done", "running", "ready", "blocked"];

export function EffortCard({
  model,
  busy,
  doneExpanded,
  onToggleDone,
  onOpenThread,
  onRun,
}: {
  model: EffortModel;
  busy: string | null;
  doneExpanded: boolean;
  onToggleDone: () => void;
  onOpenThread: (threadId: string) => void;
  onRun: (row: TaskRow, event: Modifiers) => void;
}) {
  const { done, total } = model.progress;
  const states = GROUPS.filter((state) => model.groups[state].length > 0);
  const ticks = PROGRESS_ORDER.flatMap((state) => model.groups[state].map(() => STATE_STATUS[state]));

  return (
    <Card label={model.slug}>
      <CardHeader title={model.slug} aside={total > 0 ? `${done}/${total}` : null} />
      {total > 0 ? <Ticks statuses={ticks} label={`${done} of ${total} done`} /> : null}
      {states.length === 0 ? <CardText>No tickets or open issues</CardText> : null}

      {states.map((state) => {
        const rows = model.groups[state];
        const collapsible = state === "done";
        const open = !collapsible || doneExpanded;
        return (
          <CardSection
            key={state}
            aside={rows.length}
            label={
              collapsible ? (
                <CollapsibleLabel inset={false} open={open} onToggle={onToggleDone} aside={rows.length}>
                  {STATE_LABEL[state]}
                </CollapsibleLabel>
              ) : (
                STATE_LABEL[state]
              )
            }
          >
            {open ? (
              <ul>
                {rows.map((row) => (
                  <TicketRow key={row.ref} row={row} busy={busy} onOpenThread={onOpenThread} onRun={onRun} />
                ))}
              </ul>
            ) : null}
          </CardSection>
        );
      })}
    </Card>
  );
}
