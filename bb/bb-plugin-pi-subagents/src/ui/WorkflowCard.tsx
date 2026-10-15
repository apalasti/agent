import type { Agent, Workflow } from "../contract";
import { Card, CardHeader, CardText, RowOpen, StatusWord, Words } from "../kit";
import { elapsed, kTokens } from "./format";
import { AgentStatusWord } from "./status";
import { AgentTicks, PhaseTrail } from "./WorkflowParts";

export function agentProgress(children: Agent[]): { finished: number; total: number } {
  return { finished: children.filter((agent) => agent.status !== "running").length, total: children.length };
}

type WorkflowCardProps = { workflow: Workflow; children: Agent[]; now: number; onOpen: () => void };

export function WorkflowCard({ workflow, children, now, onOpen }: WorkflowCardProps) {
  return (
    <Card label={workflow.name} interactive>
      <CardHeader title={<RowOpen onClick={onOpen}>{workflow.name}</RowOpen>} aside={elapsed(workflow.startedAt, workflow.endedAt, now)} />
      <WorkflowWords workflow={workflow} children={children} />
      {workflow.error ? (
        <p className="mt-1 text-destructive-text">{workflow.error}</p>
      ) : workflow.description ? (
        <CardText className="mt-1">{workflow.description}</CardText>
      ) : null}
      {workflow.phases.length > 0 ? <PhaseTrail phases={workflow.phases} className="mt-1" /> : null}
    </Card>
  );
}

export function WorkflowWords({ workflow, children, duration }: { workflow: Workflow; children: Agent[]; duration?: string | null }) {
  const { finished, total } = agentProgress(children);
  const failed = children.filter((agent) => agent.status === "failed").length;
  return (
    <Words>
      <span>Workflow</span>
      <AgentStatusWord status={workflow.status} />
      {duration ? <span className="tabular-nums">{duration}</span> : null}
      {total > 0 ? (
        <span className="tabular-nums">
          {finished}/{total} agents
        </span>
      ) : (
        <span>{workflow.status === "running" ? "None started yet" : "No agents"}</span>
      )}
      {failed > 0 ? (
        <StatusWord status="failed" glyph={false}>
          {failed} failed
        </StatusWord>
      ) : null}
      {total > 0 ? <AgentTicks agents={children} /> : null}
      {workflow.status !== "running" && workflow.totalTokens ? <span className="tabular-nums">{kTokens(workflow.totalTokens)} tokens</span> : null}
    </Words>
  );
}
