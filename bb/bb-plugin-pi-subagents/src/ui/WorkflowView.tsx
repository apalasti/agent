import { agentKey, type Agent, type Workflow } from "../contract";
import { CardStack, CodeWell, Group, InlineNote, PanelBody, Prose, SubViewHeader } from "../kit";
import { AgentCard } from "./AgentCard";
import { elapsed } from "./format";
import { WorkflowWords } from "./WorkflowCard";
import { PhaseList, inStartOrder } from "./WorkflowParts";

type WorkflowViewProps = {
  workflow: Workflow;
  children: Agent[];
  now: number;
  onBack: () => void;
  onOpenAgent: (key: string) => void;
};

export function WorkflowView({ workflow, children, now, onBack, onOpenAgent }: WorkflowViewProps) {
  const agents = inStartOrder(children);
  const titles = distinctTitles(agents);
  return (
    <>
      <SubViewHeader title={workflow.name} onBack={onBack} />
      <PanelBody>
        <div className="flex flex-col gap-1 px-3 pt-2.5 pb-3 text-xs">
          <WorkflowWords workflow={workflow} children={children} duration={elapsed(workflow.startedAt, workflow.endedAt, now)} />
          {workflow.error ? <p className="text-destructive-text">{workflow.error}</p> : null}
          {workflow.description ? <p className="text-muted-foreground">{workflow.description}</p> : null}
        </div>
        {workflow.phases.length > 0 ? (
          <Group label="Phases" aria-label="Phases">
            <div className="px-3 pb-2">
              <PhaseList phases={workflow.phases} />
            </div>
          </Group>
        ) : null}
        {workflow.result ? (
          <Group label="Result" aria-label="Result">
            <ResultBody result={workflow.result} />
          </Group>
        ) : null}
        {agents.length > 0 || workflow.status === "running" ? (
          <Group label="Agents" aria-label="Agents" aside={agents.length > 0 ? agents.length : undefined}>
            {agents.length === 0 ? (
              <InlineNote className="pt-0">No agents started yet.</InlineNote>
            ) : (
              <CardStack as="ul" className="pt-0.5">
                {agents.map((agent) => (
                  <li key={agentKey(agent)}>
                    <AgentCard agent={agent} title={titles.get(agentKey(agent))} now={now} onOpen={() => onOpenAgent(agentKey(agent))} />
                  </li>
                ))}
              </CardStack>
            )}
          </Group>
        ) : null}
      </PanelBody>
    </>
  );
}

function distinctTitles(agents: Agent[]): Map<string, string> {
  const groups = new Map<string, Agent[]>();
  for (const agent of agents) groups.set(agent.description, [...(groups.get(agent.description) ?? []), agent]);
  const titles = new Map<string, string>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const lines = group.map((agent) => agent.prompt.split("\n").map((line) => line.trim()).filter(Boolean));
    group.forEach((agent, index) => {
      const own = lines[index]!.find((line) => !lines.every((other) => other.includes(line)));
      titles.set(agentKey(agent), own ?? `${agent.agentType} ${index + 1}`);
    });
  }
  return titles;
}

function ResultBody({ result }: { result: string }) {
  const parsed = parseJson(result);
  if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed))
    return (
      <dl className="px-3 pb-1">
        {Object.entries(parsed).map(([key, value]) => (
          <div key={key} className="flex h-5.5 items-baseline gap-3">
            <dt className="min-w-0 flex-1 truncate text-sm text-foreground">{key}</dt>
            <dd className="min-w-0 max-w-2/3 shrink truncate text-right text-xs text-muted-foreground">{plainValue(value)}</dd>
          </div>
        ))}
      </dl>
    );
  if (/^\s*[[{]/.test(result))
    return (
      <div className="px-3 pb-2">
        <CodeWell>{result}</CodeWell>
      </div>
    );
  return (
    <div className="px-3 pb-1">
      <Prose content={closeCutCodeSpan(result)} />
    </div>
  );
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function plainValue(value: unknown): string {
  if (value === null) return "—";
  return typeof value === "string" ? value : JSON.stringify(value);
}

// Upstream cuts the preview at 500 characters, which can leave a code span open.
function closeCutCodeSpan(text: string): string {
  if (!text.endsWith("…") || (text.match(/`/g) ?? []).length % 2 === 0) return text;
  return `${text.slice(0, -1)}\`…`;
}
