import type { Agent } from "../contract";

export type LiveState = { label: string; since: number; inFlight: boolean };

export function liveState(agent: Agent, now: number): LiveState {
  const last = agent.steps[agent.steps.length - 1];
  if (!last) return { label: "Starting…", since: agent.startedAt ?? now, inFlight: false };
  if (last.kind === "tool" && last.result === null) return { label: `${last.name}: ${last.summary}`, since: last.at, inFlight: true };
  return { label: "Thinking…", since: last.endAt ?? last.at, inFlight: false };
}
