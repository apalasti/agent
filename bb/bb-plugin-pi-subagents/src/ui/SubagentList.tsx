import { agentKey, type ThreadAgents } from "../contract";
import { CardStack, PanelBody, SectionLabel } from "../kit";
import { AgentCard } from "./AgentCard";
import type { View } from "./SubagentsPanel";
import { WorkflowCard } from "./WorkflowCard";

const runningFirstThenNewest = <T extends { status: string; startedAt: number | null }>(items: T[]): T[] =>
  [...items].sort((a, b) => Number(b.status === "running") - Number(a.status === "running") || (b.startedAt ?? 0) - (a.startedAt ?? 0));

export function SubagentList({ data, now, onOpen }: { data: ThreadAgents; now: number; onOpen: (view: View) => void }) {
  const workflows = runningFirstThenNewest(data.workflows);
  const agents = runningFirstThenNewest(data.agents.filter((agent) => agent.workflowId === null));
  const labelled = workflows.length > 0 && agents.length > 0;
  const stackClass = labelled ? "pt-0.5" : undefined;
  return (
    <PanelBody>
      {workflows.length > 0 ? (
        <>
          {labelled ? <SectionLabel aside={workflows.length}>Workflows</SectionLabel> : null}
          <CardStack as="ul" className={stackClass}>
            {workflows.map((workflow) => (
              <li key={workflow.runId}>
                <WorkflowCard
                  workflow={workflow}
                  children={data.agents.filter((agent) => agent.workflowId === workflow.runId)}
                  now={now}
                  onOpen={() => onOpen({ kind: "workflow", runId: workflow.runId })}
                />
              </li>
            ))}
          </CardStack>
        </>
      ) : null}
      {agents.length > 0 ? (
        <>
          {labelled ? <SectionLabel aside={agents.length}>Agents</SectionLabel> : null}
          <CardStack as="ul" className={stackClass}>
            {agents.map((agent) => (
              <li key={agentKey(agent)}>
                <AgentCard agent={agent} now={now} onOpen={() => onOpen({ kind: "agent", key: agentKey(agent), from: { kind: "list" } })} />
              </li>
            ))}
          </CardStack>
        </>
      ) : null}
    </PanelBody>
  );
}
