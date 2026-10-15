import type { AgentStatus } from "../contract";
import { type Status, StatusWord } from "../kit";

export const STATUS_OF: Record<AgentStatus, Status> = {
  running: "running",
  done: "done",
  "needs-look": "warning",
  failed: "failed",
  unknown: "idle",
};

export const WORD: Record<AgentStatus, string> = {
  running: "Running",
  done: "Completed",
  "needs-look": "No report",
  failed: "Failed",
  unknown: "Unknown",
};

export function AgentStatusWord({ status }: { status: AgentStatus }) {
  return (
    <StatusWord status={STATUS_OF[status]} glyph={false}>
      {WORD[status]}
    </StatusWord>
  );
}
