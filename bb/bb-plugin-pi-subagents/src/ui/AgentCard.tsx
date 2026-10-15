import type { Agent } from "../contract";
import { Card, CardHeader, RowOpen, Words } from "../kit";
import { LiveText } from "./details";
import { elapsed, kTokens, shortModel } from "./format";
import { AgentStatusWord, WORD } from "./status";

function toolUses(agent: Agent): number {
  return agent.steps.filter((step) => step.kind === "tool").length;
}

type AgentCardProps = { agent: Agent; title?: string; now: number; onOpen: () => void };

export function AgentCard({ agent, title = agent.description, now, onOpen }: AgentCardProps) {
  const uses = toolUses(agent);
  return (
    <Card label={title} interactive>
      <CardHeader title={<RowOpen onClick={onOpen}>{title}</RowOpen>} aside={elapsed(agent.startedAt, agent.endedAt, now)} />
      <Words>
        <AgentStatusWord status={agent.status} />
        <span>{agent.agentType}</span>
        <span>{shortModel(agent.model)}</span>
        {agent.totalTokens !== null ? <span className="tabular-nums">{kTokens(agent.totalTokens)} tokens</span> : null}
        <span className="tabular-nums">{uses === 1 ? "1 tool use" : `${uses} tool uses`}</span>
      </Words>
      {agent.status === "running" ? (
        <p className="flex min-w-0 text-muted-foreground">
          <span className="sr-only">{WORD.running}: </span>
          <LiveText agent={agent} now={now} />
        </p>
      ) : null}
    </Card>
  );
}
