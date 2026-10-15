import { useBbNavigate, type PluginThreadHeaderActionProps } from "@get-bb/plugin-sdk/app";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { agentKey, type Agent, type AgentStatus, type ThreadAgents, type Workflow } from "../contract";
import { HeaderPill as Pill, Spinner, type Status, StatusWord } from "../kit";
import { LiveText } from "./details";
import { shortModel } from "./format";
import { useNow, useThreadAgents } from "./useThreadAgents";
import { agentProgress } from "./WorkflowCard";

export const PANEL_ACTION_ID = "pi-subagents";

export function HeaderPill({ threadId }: PluginThreadHeaderActionProps) {
  const { data } = useThreadAgents(threadId);
  const navigate = useBbNavigate();
  const { agents, workflows, running, runningWorkflows } = summarize(data);
  const isRunning = running.length + runningWorkflows.length > 0;
  const now = useNow(isRunning);
  if (agents.length === 0 && workflows.length === 0) return null;

  const label = isRunning ? runningLabel(running, runningWorkflows) : idleSummary([...agents, ...workflows]).text;
  return (
    <TooltipProvider>
      <Tooltip delayDuration={200}>
        <TooltipTrigger asChild>
          <Pill aria-label={`Subagents: ${label}`} onClick={() => navigate.openThreadPanel({ actionId: PANEL_ACTION_ID })}>
            {isRunning ? (
              <RunningContent label={label} />
            ) : (
              <IdleContent items={[...agents, ...workflows]} />
            )}
          </Pill>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-96">
          {isRunning ? (
            <RunningTooltip running={running} workflows={runningWorkflows} agents={data?.agents ?? []} now={now} />
          ) : (
            "Open the subagents panel"
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function summarize(data: ThreadAgents | null) {
  const agents = (data?.agents ?? []).filter((agent) => agent.workflowId === null);
  const workflows = data?.workflows ?? [];
  return {
    agents,
    workflows,
    running: agents.filter((agent) => agent.status === "running"),
    runningWorkflows: workflows.filter((workflow) => workflow.status === "running"),
  };
}

function runningLabel(running: Agent[], workflows: Workflow[]): string {
  return `${running.length + workflows.length} running`;
}

function idleSummary(items: { status: AgentStatus }[]): { text: string; status: Status } {
  const failed = items.filter((item) => item.status === "failed").length;
  if (failed > 0) return { text: `${failed} failed`, status: "failed" };
  const needLook = items.filter((item) => item.status === "needs-look").length;
  if (needLook > 0) return { text: needLook === 1 ? "1 needs a look" : `${needLook} need a look`, status: "warning" };
  const done = items.filter((item) => item.status === "done").length;
  if (done > 0) return { text: `${done} done`, status: "done" };
  return { text: `${items.length} unknown`, status: "idle" };
}

function IdleContent({ items }: { items: { status: AgentStatus }[] }) {
  const { text, status } = idleSummary(items);
  return <StatusWord status={status}>{text}</StatusWord>;
}

function RunningContent({ label }: { label: string }) {
  return (
    <>
      <Spinner className="text-muted-foreground" />
      <span className="min-w-0 truncate">{label}</span>
    </>
  );
}

type RunningTooltipProps = { running: Agent[]; workflows: Workflow[]; agents: Agent[]; now: number };

function RunningTooltip({ running, workflows, agents, now }: RunningTooltipProps) {
  return (
    <ul className="flex flex-col gap-1.5 py-0.5 text-xs">
      {workflows.map((workflow) => {
        const { finished, total } = agentProgress(agents.filter((agent) => agent.workflowId === workflow.runId));
        return (
          <li key={workflow.runId} className="flex min-w-0 gap-2">
            <span className="min-w-0 truncate font-medium">{workflow.name}</span>
            <span className="shrink-0">
              {total === 0 ? (
                "Workflow, starting"
              ) : (
                <>
                  Workflow, <span className="tabular-nums">{finished}/{total}</span> agents
                </>
              )}
            </span>
          </li>
        );
      })}
      {running.map((agent) => {
        const percent = agent.contextWindow > 0 ? Math.round((agent.context / agent.contextWindow) * 100) : 0;
        return (
          <li key={agentKey(agent)} className="flex min-w-0 flex-col">
            <span className="flex min-w-0 gap-2">
              <span className="min-w-0 truncate font-medium">{agent.description}</span>
              <span className="shrink-0">
                {shortModel(agent.model)}, <span className="tabular-nums">{percent}%</span> context
              </span>
            </span>
            <LiveText agent={agent} now={now} />
          </li>
        );
      })}
    </ul>
  );
}
