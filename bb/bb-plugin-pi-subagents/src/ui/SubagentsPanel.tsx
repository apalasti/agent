import { useState } from "react";
import type { PluginThreadPanelProps } from "@get-bb/plugin-sdk/app";
import { agentKey, type ThreadAgents } from "../contract";
import { Callout, PanelState } from "../kit";
import { SubagentList } from "./SubagentList";
import { TranscriptView } from "./TranscriptView";
import { useNow, useThreadAgents } from "./useThreadAgents";
import { WorkflowView } from "./WorkflowView";

export type View = { kind: "list" } | { kind: "workflow"; runId: string } | { kind: "agent"; key: string; from: View };

const LIST: View = { kind: "list" };

export function SubagentsPanel({ threadId }: PluginThreadPanelProps) {
  const { data, error } = useThreadAgents(threadId);
  return (
    <div className="flex h-full min-h-0 flex-col">
      {data === null ? (
        error ? <PanelState kind="error">{error}</PanelState> : <PanelState kind="loading">Loading…</PanelState>
      ) : (
        <>
          {error ? <Callout tone="error">{error}</Callout> : null}
          {data.agents.length === 0 && data.workflows.length === 0 ? (
            <PanelState kind="empty">No pi subagents or workflows in this thread.</PanelState>
          ) : (
            <Views key={threadId} data={data} />
          )}
        </>
      )}
    </div>
  );
}

function Views({ data }: { data: ThreadAgents }) {
  const [view, setView] = useState<View>(LIST);
  const anyRunning = data.agents.some((agent) => agent.status === "running") || data.workflows.some((w) => w.status === "running");
  const now = useNow(anyRunning);

  if (view.kind === "agent") {
    const agent = data.agents.find((candidate) => agentKey(candidate) === view.key);
    if (agent) return <TranscriptView agent={agent} now={now} onBack={() => setView(view.from)} />;
  }
  if (view.kind === "workflow") {
    const workflow = data.workflows.find((candidate) => candidate.runId === view.runId);
    if (workflow)
      return (
        <WorkflowView
          workflow={workflow}
          children={data.agents.filter((agent) => agent.workflowId === workflow.runId)}
          now={now}
          onBack={() => setView(LIST)}
          onOpenAgent={(key) => setView({ kind: "agent", key, from: view })}
        />
      );
  }
  return <SubagentList data={data} now={now} onOpen={setView} />;
}
