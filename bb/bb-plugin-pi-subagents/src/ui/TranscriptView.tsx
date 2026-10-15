import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useComposer } from "@get-bb/plugin-sdk/app";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import type { Agent, Step } from "../contract";
import {
  CodeWell,
  CollapsibleLabel,
  Group,
  Hint,
  LinkButton,
  PanelBody,
  PanelFooter,
  Prose,
  RowButton,
  RowIconButton,
  Spinner,
  StatusWord,
  SubViewHeader,
  Words,
} from "../kit";
import { activitySummary } from "./activity";
import { LiveText } from "./details";
import { clock, duration, elapsed, kTokens, shortModel } from "./format";
import { liveState } from "./live";
import { AgentStatusWord } from "./status";

const COPIED_MS = 1_500;

export function TranscriptView({ agent, now, onBack }: { agent: Agent; now: number; onBack: () => void }) {
  const took = elapsed(agent.startedAt, agent.endedAt, now);
  return (
    <>
      <SubViewHeader title={agent.description} onBack={onBack} />
      <PanelBody>
        <div className="flex flex-col gap-2 px-3 pt-2.5 pb-1 text-xs">
          <Words>
            <AgentStatusWord status={agent.status} />
            <span>{agent.agentType}</span>
            <span>{shortModel(agent.model)}</span>
            {took ? <span className="tabular-nums">{took}</span> : null}
            {agent.totalTokens !== null ? <span className="tabular-nums">{kTokens(agent.totalTokens)} tokens</span> : null}
          </Words>
          <PromptWell prompt={agent.prompt} />
          <ActivitySummary agent={agent} now={now} />
        </div>
        {agent.status !== "running" ? (
          <Group label="Report">
            <div className="px-3 pb-2">
              <Outcome agent={agent} />
            </div>
          </Group>
        ) : null}
      </PanelBody>
      {agent.workflowId === null && !agent.pending ? <AgentActions agent={agent} /> : null}
    </>
  );
}

function PromptWell({ prompt }: { prompt: string }) {
  const body = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const [copied, setCopied] = useState(false);

  useLayoutEffect(() => {
    const el = body.current;
    if (!el || expanded) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [prompt, expanded]);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <div className="relative rounded-md bg-surface-recessed py-2 pr-7 pl-2.5">
      <div ref={body} className={cn(!expanded && "max-h-20 overflow-hidden", !expanded && overflows && "mask-b-from-70%")}>
        <p className="whitespace-pre-wrap break-words text-xs text-foreground">{prompt}</p>
      </div>
      {overflows ? (
        <LinkButton className="mt-1" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show less" : "Show more"}
        </LinkButton>
      ) : null}
      <Hint label="Copy prompt">
        <RowIconButton
          icon={copied ? "Check" : "Copy"}
          label="Copy prompt"
          className="absolute top-1.5 right-1.5 text-subtle-foreground hover:text-foreground"
          onClick={() => void navigator.clipboard.writeText(prompt).then(() => setCopied(true))}
        />
      </Hint>
    </div>
  );
}

function ActivitySummary({ agent, now }: { agent: Agent; now: number }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const running = agent.status === "running";
  const steps = listedSteps(agent);
  if (steps.length === 0) return running ? <LiveLine agent={agent} now={now} /> : null;
  return (
    <section>
      <CollapsibleLabel open={open} onToggle={() => setOpen(!open)} inset={false}>
        {activitySummary(agent.steps) || "No tool calls"}
      </CollapsibleLabel>
      {open ? (
        <div className="-mx-1.5 grid grid-cols-[auto_minmax(0,1fr)_auto] font-mono text-xs">
          {steps.map((step, index) => (
            <StepLine
              key={index}
              step={step}
              inFlight={running && step.kind === "tool" && step.result === null}
              now={now}
              isSelected={selected === index}
              onToggle={() => setSelected(selected === index ? null : index)}
            />
          ))}
        </div>
      ) : null}
      {running && (!open || !liveState(agent, now).inFlight) ? <LiveLine agent={agent} now={now} /> : null}
    </section>
  );
}

function listedSteps(agent: Agent): Step[] {
  const last = agent.steps[agent.steps.length - 1];
  const opensReport = last?.kind === "text" && agent.report?.trimStart().startsWith(last.input.trim().slice(0, 60));
  return opensReport ? agent.steps.slice(0, -1) : agent.steps;
}

function LiveLine({ agent, now }: { agent: Agent; now: number }) {
  return (
    <p className="flex items-center gap-1 text-xs text-muted-foreground">
      <Spinner className="size-3" />
      <LiveText agent={agent} now={now} />
    </p>
  );
}

type StepLineProps = { step: Step; inFlight: boolean; now: number; isSelected: boolean; onToggle: () => void };

function StepLine({ step, inFlight, now, isSelected, onToggle }: StepLineProps) {
  return (
    <>
      <Hint label={clock(step.at)}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isSelected}
          className={cn(
            "col-span-3 grid h-5.5 cursor-pointer grid-cols-subgrid items-center gap-x-2 rounded-md px-1.5 text-left outline-none hover:bg-state-hover focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset",
            isSelected && "bg-surface-selected hover:bg-surface-selected",
          )}
        >
          {step.kind === "text" ? (
            <span />
          ) : (
            <span className={cn("max-w-28 truncate", step.isError ? "text-destructive-text" : "text-subtle-foreground")}>{step.name}</span>
          )}
          <span className={cn("min-w-0 truncate", step.kind === "text" ? "font-sans text-muted-foreground" : "text-foreground")}>{step.summary}</span>
          <span className="text-right font-sans tabular-nums text-subtle-foreground">
            <StepTiming step={step} inFlight={inFlight} now={now} />
          </span>
        </button>
      </Hint>
      {isSelected ? (
        <div className="col-span-2 col-start-2 pt-0.5 pr-1.5 pb-1.5">
          <StepIO step={step} />
        </div>
      ) : null}
    </>
  );
}

function StepTiming({ step, inFlight, now }: { step: Step; inFlight: boolean; now: number }) {
  if (inFlight)
    return (
      <span className="inline-flex items-center gap-1">
        <Spinner className="size-3" />
        {duration(now - step.at)}
      </span>
    );
  if (step.isError) return <span className="text-destructive-text">error</span>;
  if (step.kind === "tool" && step.endAt !== null && step.endAt - step.at >= 1000) return <>{duration(step.endAt - step.at)}</>;
  return null;
}

function StepIO({ step }: { step: Step }) {
  if (step.kind === "text")
    return (
      <div className="rounded-md bg-surface-recessed px-2.5 py-2 font-sans">
        <Prose content={step.input} size="xs" />
      </div>
    );
  return (
    <div className="space-y-1">
      {step.input ? <CodeWell>{step.input}</CodeWell> : null}
      {step.result !== null ? (
        <CodeWell tone={step.isError ? "error" : "muted"}>{step.result || "(empty)"}</CodeWell>
      ) : step.kind === "tool" ? (
        <p className="text-muted-foreground">in flight…</p>
      ) : null}
    </div>
  );
}

function Outcome({ agent }: { agent: Agent }) {
  if (agent.report !== null) return <Prose content={agent.report} />;
  return (
    <p className="text-xs">
      {agent.status === "failed" ? (
        <StatusWord status="failed">Failed without a report</StatusWord>
      ) : (
        <StatusWord status="warning">No report handed back</StatusWord>
      )}
    </p>
  );
}

function AgentActions({ agent }: { agent: Agent }) {
  const composer = useComposer();
  const draft = (text: string) => composer.insert(text, { at: "end", block: true });
  return (
    <PanelFooter>
      <Hint label="Drafts the instruction in the composer; you send it">
        {agent.status === "running" ? (
          <RowButton onClick={() => draft(`Use steer_subagent on agent \`${agent.agentId}\`: `)}>
            <Icon name="ArrowTurnForward" aria-hidden />
            Steer…
          </RowButton>
        ) : (
          <RowButton onClick={() => draft(`Resume agent \`${agent.agentId}\` (Agent tool, resume) and `)}>
            <Icon name="MessageSquarePlus" aria-hidden />
            Follow up…
          </RowButton>
        )}
      </Hint>
    </PanelFooter>
  );
}
