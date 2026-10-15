import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import type { Agent, Workflow } from "../contract";
import { Ticks } from "../kit";
import { STATUS_OF } from "./status";

export const inStartOrder = (agents: Agent[]) => [...agents].sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0));

export function PhaseList({ phases }: { phases: Workflow["phases"] }) {
  return (
    <ol>
      {phases.map((phase, index) => (
        <li key={phase.title} className="flex min-h-5.5 items-baseline gap-2">
          <span className="w-3 shrink-0 text-xs tabular-nums text-subtle-foreground">{index + 1}</span>
          <p className="min-w-0 text-sm text-foreground">
            {phase.title}
            {phase.detail ? <span className="ml-2 text-xs text-muted-foreground">{phase.detail}</span> : null}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function PhaseTrail({ phases, className }: { phases: Workflow["phases"]; className?: string }) {
  return (
    <ol aria-label="Phases" className={cn("flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 text-muted-foreground", className)}>
      {phases.map((phase, index) => (
        <li key={phase.title} className="flex min-w-0 items-center gap-1">
          {index > 0 ? <Icon name="ChevronRight" aria-hidden className="size-3 shrink-0 text-subtle-foreground" /> : null}
          <span className="truncate">{phase.title}</span>
        </li>
      ))}
    </ol>
  );
}

export function AgentTicks({ agents }: { agents: Agent[] }) {
  return (
    <span role="list" aria-label="Agents" className="flex min-w-0 flex-wrap items-center gap-1">
      {inStartOrder(agents).map((agent) => (
        <span key={agent.agentId} role="listitem" title={agent.description} aria-label={`${agent.description}: ${agent.status}`} className="flex">
          <Ticks statuses={[STATUS_OF[agent.status]]} />
        </span>
      ))}
    </span>
  );
}
