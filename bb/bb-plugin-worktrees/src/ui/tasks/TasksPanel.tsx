import { Fragment, useMemo } from "react";
import { experimental_ProviderModelPicker as ProviderModelPicker, useBbNavigate, type PluginThreadPanelProps } from "@get-bb/plugin-sdk/app";
import { Icon } from "@/components/ui/icon";
import { CardStack, Hint, Mono, PanelBody, PanelFooter, PanelState, PanelToolbar, StatusDot, Words } from "../../kit";
import { useScratchView, useTasksExpanded, useThreadWorktree, useWorktreesRpc } from "../data";
import { BatchCard } from "./BatchCard";
import { ChartFooter } from "./ChartFooter";
import { EffortCard } from "./EffortCard";
import { HandoffCard } from "./HandoffCard";
import { effortModel, legend, liveThreadMap, type EffortModel, type TaskRow, type TaskState } from "./model";
import { STATE_LABEL, STATE_STATUS } from "./tone";
import { needsPiWarning, useLaunch, type Modifiers } from "./useLaunch";

type Worktree = { projectId: string; path: string; label: string };

const LEGEND_ORDER: readonly TaskState[] = ["running", "ready", "blocked"];

export function TasksPanel({ threadId }: PluginThreadPanelProps) {
  const located = useThreadWorktree(threadId);

  if (located.status === "found") return <WorktreeTasks key={`${located.projectId}:${located.path}`} {...located} />;
  if (located.status === "error") return <PanelState kind="error">{located.message}</PanelState>;
  if (located.status === "outside") {
    return <PanelState kind="empty">This thread isn't in a git worktree, so there is no .scratch to show.</PanelState>;
  }
  return <PanelState kind="loading">Reading .scratch…</PanelState>;
}

function WorktreeTasks({ projectId, path, label }: Worktree) {
  const rpc = useWorktreesRpc();
  const navigate = useBbNavigate();
  const { view, error, reload } = useScratchView(projectId, path);
  const { agent, setAgent, busy, launch } = useLaunch({ projectId, path }, reload);
  const { isExpanded, toggle } = useTasksExpanded();

  const models = useMemo(() => {
    const live = liveThreadMap(view);
    return view?.efforts.map((effort) => effortModel(effort, live)) ?? [];
  }, [view]);
  const counts = legend(models);
  const openIssues = models.reduce((sum, model) => sum + model.batch.open.length, 0);
  const handoffs = models.filter((model) => model.handoffReady).length;
  const target = { projectId, path };

  const run = (row: TaskRow, event: Modifiers) =>
    launch(row.ref, row.ref, event, (agentRequest) => rpc.call("runTicket", { ...target, ref: row.ref, ...agentRequest }));
  const orchestrate = (model: EffortModel, event: Modifiers) => {
    const numbers = model.batch.open.map((issue) => issue.number);
    launch(`${model.slug}/orchestrate`, `${model.slug}/${numbers.join(", ")}`, event, (agentRequest) =>
      rpc.call("orchestrate", { ...target, effort: model.slug, issues: numbers, ...agentRequest }),
    );
  };
  const handoff = (slug: string, event: Modifiers) =>
    launch(`${slug}/handoff`, `${slug} handoff`, event, (agentRequest) => rpc.call("handoff", { ...target, effort: slug, ...agentRequest }));
  const chart = (idea: string, event: Modifiers) =>
    launch("chart", "charting", event, (agentRequest) => rpc.call("chart", { ...target, idea, ...agentRequest }));

  return (
    <div className="flex h-full min-h-0 flex-col text-sm">
      <PanelToolbar className="gap-3 px-3">
        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-muted-foreground" title={path}>
          <Icon name="GitBranch" className="size-3.5 shrink-0" aria-hidden="true" />
          <Mono className="min-w-0 truncate">{label}</Mono>
        </span>
        {models.length > 0 ? (
          <Words className="shrink-0 flex-nowrap text-xs">
            {LEGEND_ORDER.filter((state) => counts[state] > 0).map((state) => (
              <span key={state} className="flex items-center gap-1">
                <StatusDot status={STATE_STATUS[state]} />
                {counts[state]} {STATE_LABEL[state].toLowerCase()}
              </span>
            ))}
            {openIssues > 0 ? <span>{openIssues} open</span> : null}
            {handoffs > 0 ? <span>{handoffs} to hand off</span> : null}
          </Words>
        ) : null}
      </PanelToolbar>

      <PanelBody>
        {error !== null && view === null ? (
          <PanelState kind="error" onRetry={reload}>
            {error}
          </PanelState>
        ) : view === null ? (
          <PanelState kind="loading">Reading .scratch…</PanelState>
        ) : models.length === 0 ? (
          <PanelState kind="empty">No maps or issues in this worktree's .scratch yet.</PanelState>
        ) : (
          <CardStack>
            {models.map((model) => (
              <Fragment key={model.slug}>
                {model.progress.total > 0 || (model.batch.open.length === 0 && !model.handoffReady) ? (
                  <EffortCard
                    model={model}
                    busy={busy}
                    doneExpanded={isExpanded(`done:${model.slug}`)}
                    onToggleDone={() => toggle(`done:${model.slug}`)}
                    onOpenThread={navigate.toThread}
                    onRun={run}
                  />
                ) : null}
                <BatchCard
                  slug={model.slug}
                  batch={model.batch}
                  busy={busy}
                  onOpenThread={navigate.toThread}
                  onOrchestrate={(event) => orchestrate(model, event)}
                />
                {model.handoffReady ? <HandoffCard slug={model.slug} busy={busy} onHandoff={(event) => handoff(model.slug, event)} /> : null}
              </Fragment>
            ))}
          </CardStack>
        )}
      </PanelBody>

      <PanelFooter className="flex-col flex-nowrap items-stretch gap-1">
        <ChartFooter busy={busy} onChart={chart} />
        {agent !== null ? (
          <div className="flex min-w-0 items-center gap-2">
            <ProviderModelPicker
              value={agent}
              onChange={setAgent}
              disabled={busy !== null}
              className="-ml-1 h-6 text-xs font-normal [&_[data-icon-root]]:size-3.5"
            />
            {needsPiWarning(view, agent.providerId) ? (
              <Hint label="Orchestration uses pi subagents; other providers can't run them.">
                <span tabIndex={0} className="ml-auto flex min-w-0 items-center gap-1 text-xs text-warning-text">
                  <Icon name="AlertTriangle" aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="truncate">Orchestration needs pi</span>
                </span>
              </Hint>
            ) : null}
          </div>
        ) : null}
      </PanelFooter>
    </div>
  );
}
