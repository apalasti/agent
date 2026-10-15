import { cn } from "@/lib/utils";
import type { Agent } from "../contract";
import { duration } from "./format";
import { liveState } from "./live";

export function LiveText({ agent, now, className }: { agent: Agent; now: number; className?: string }) {
  const live = liveState(agent, now);
  return (
    <span className={cn("flex min-w-0 items-baseline gap-2 text-xs", live.inFlight && "font-mono", className)}>
      <span className="min-w-0 truncate">{live.label}</span>
      {live.inFlight ? <span className="shrink-0 tabular-nums">{duration(now - live.since)}</span> : null}
    </span>
  );
}
