# bb-plugin-pi-subagents — design

Makes pi subagents (`@tintinweb/pi-subagents` 0.19: the `Agent` tool and `SubagentWorkflow` runs) in a bb thread on
the pi provider observable and actionable. Plugin id `pi-subagents`, display name "Subagents".
This replaced the Claude Code design (`bb-plugin-claude-subagents`, which read `~/.claude/projects/`); Claude Code
support is dropped.

Principle: every element on screen is either something to act on or tells you whether to act.

Styling follows [bb/STYLE.md](../STYLE.md) and is built from the shared kit in `src/kit/` (synced from `bb/kit/src/`).

## What the user sees

- **Header pill** (`experimental_threadHeaderAction`), hidden when the thread has no top-level agents or workflows.
  Workflow children are never counted as agents. Regular weight, like bb's Tasks button beside it.
  - Anything running: spinner and "N running", counting running top-level agents and workflows together.
    (Replaces: a per-kind label — "N running, M workflow(s)", "Workflow: <name>" — followed by the newest agent's
    live label, which crowded the thread header.) Tooltip (plain text): each running workflow as "Workflow,
    finished/total agents" ("Workflow, starting" before its first child), each running agent with model and
    context % over its live label. (Replaces: "·" between the parts; the workflow line counted the journal's
    done + failed, which disagreed with the card's count.)
  - Nothing running: red "N failed" if any failed, else amber "N need a look" ("1 needs a look"; no report), else
    muted "N done", else subtle "N unknown", over top-level agents and workflows together, each with its kit
    status glyph. (Replaces: failed counted amber under "need a look"; before that, a green done count.)
  - Click opens the panel.
- **Panel** (`threadPanelAction`, layout `flush`) with in-panel navigation between three views:
  - **List**: kit `Card`s in a `CardStack` — workflows (running first, then newest), then top-level agents (same
    order); when there are both, each stack sits under a "Workflows" / "Agents" section label with its count.
    Empty: "No pi subagents or workflows in this thread." (Replaces: flush `TwoLineRow` groups.)
  - **Agent card** (interactive; the title is a `RowOpen` stretched over the card, so the whole card opens the
    transcript), two lines (replaces three: type and status, then model, tokens and tool uses):
    1. description, duration (live while running) on the right. (Replaces: a spinner before the duration, which
       doubled the one the running status word now carries.)
    2. one `Words` line that may wrap: status word (toned per the table below; no glyph but the kit spinner on
       "Running"), agent type, model (`Sonnet 5.5`), `162.3k tokens`, `44 tool uses`. The kit `Words` keeps each
       item whole and sets no tabular figures, which in Inter also widen hyphens; only counts that tick live
       (tokens, tool uses, durations) are `tabular-nums`. (Replaces: a local `Item` that did both per item.)
    3. only while running, the live label after an sr-only "Running: " — a tool call in mono (`bash: npm test`),
       "Starting…" or "Thinking…" in sans (replaces lowercase "starting"/"thinking" in mono); the label truncates,
       the time in flight after it (`12s`) stays visible
  - **Workflow card** (interactive, opens the workflow view): name, duration; one `Words` line "Workflow  status
    finished/total agents  N failed  ticks  tokens" ("None started yet" while running with no children, "No agents"
    once finished; red "N failed" only when a child failed; tokens once finished), the ticks one per child in start order, coloured by kit status (no pulsing); the run's error in
    red if any (not clamped), else the description (two-line clamp); then the declared phase titles on one
    wrapping line, joined by small chevrons. (Replaces: a "Phases" section listing one numbered title per line.)
    Phases carry no count or ticks of their own: nothing on disk says which phase a child ran in, so the ticks
    sit once on the words line beside the agent count. (Replaces: the ticks on a line of their own under it.)
  - **Workflow view**: `<` back to the list, name; the card's words line with the duration after the status, the
    error, the description (`text-xs` muted); then hairline sections "Phases" (one dense `h-5.5` row per phase
    declared in `meta.phases`: a subtle number, the title in `text-sm`, its `detail` after it in muted `text-xs`;
    replaces a stepper of numbered circles joined by a line, with the detail on a second line), "Result" (the run's
    result preview: a JSON object as dense key/value rows, JSON that does not parse — upstream cuts the preview at
    500 characters — or an array in a `CodeWell`, anything else through the kit `Prose` with a code span left open
    by the cut closed before the "…"; replaces fencing every JSON-looking result as a code block) and "Agents" (its
    children as agent cards in start order; left out when a finished run has none). Siblings that share a
    description are titled by the first prompt line the others in that group lack, else "<type> <n>" in start
    order, since workflow children are titled by their prompt's first line and fan-outs often share it.
  - **Transcript view**: `<` back (to wherever it was opened from), description as title, "status  type  model
    duration  tokens" as words (replaces "status  model  duration"), the prompt in a recessed well as plain
    pre-wrapped `text-xs` (replaces `Prose`, which read globs like `index-*.css` as emphasis; it is the literal text
    the agent got), clamped to 5rem with the cut faded out and "Show more"/"Show less" when it overflows (replaces
    10rem, which pushed the live state below the fold; before that a 15rem clamp with no fade), a small copy button
    in the well's top-right corner copies the raw prompt; the activity summary as a kit `CollapsibleLabel` with its
    chevron after the text ("Ran 12 commands ›"; replaces a leading chevron in regular weight) that expands into
    22px step rows: tool in subtle mono (red on error), summary (tool calls in mono, the agent's text in muted sans
    with an empty tool cell), duration only when 1s or more, or a spinner while in flight; the start time is a hover hint (replaces a time column and a "says" label, and 0s on
    every quick call). Click a row for its input/result in code wells, or the agent's text through `Prose` in a
    recessed well. A last text step that opens the report is not listed again. While running, one live line (the
    spinner and live label) sits under the summary, or right after the prompt before the first step, and is
    dropped while the steps are open and a tool is in flight, since that row already shows it. Once finished, a
    "Report" section: the report (`Prose`), red "Failed without a report", or amber "No report handed back".
    (Replaces: the Report section showing the live label while running, which repeated the in-flight step.)
    Actions, in the panel footer, for top-level agents whose call has returned only, as kit `RowButton`s with an
    icon: `Steer…` while running drafts "Use steer_subagent on agent `<id>`: ";
    `Follow up…` otherwise drafts "Resume agent `<id>` (Agent tool, resume) and ". Both insert into the thread
    composer (`useComposer().insert(text, { at: "end", block: true })`); the user sends. Workflow children get no
    actions: those tools cannot address them. pi-subagents has no stop tool, so there is no `Stop…`.
  - A view whose agent or workflow vanished from the data falls back to the list.
- Status words, mapped onto the kit `STATUS` vocabulary (`src/ui/status.tsx`); cards and sub-views show the word
  without a glyph, except the kit spinner that always leads "Running"; the pill adds the kit glyph:

  | Status | Word | Kit status | Means |
  | --- | --- | --- | --- |
  | `running` | "Running" | running | working; watch the live line |
  | `done` | muted "Completed" | done | finished and handed back a report |
  | `needs-look` | amber "No report" | warning | finished without a report |
  | `failed` | red "Failed" | failed | errored, stopped or aborted |
  | `unknown` | subtle "Unknown" | idle | no completion record and transcript idle without ending its turn |

- Activity summary grouping (`activitySummary`): bash → "ran N command(s)"; read → "read <basename>" for one
  distinct file else "read N files"; edit/write → "edited <basename>" / "edited N files"; grep/find/ls →
  "searched once" / "searched N times"; anything else → "used a tool" / "used N tools"; failures as "(N failed)";
  groups in that order, comma-joined, first letter capitalised. Text steps are not counted.

## Data sources (local, read-only)

| Fact | Source |
| --- | --- |
| thread → pi session file | bb event `thread/identity` `providerThreadId` → `~/.bb/pi-bridge-sessions/<providerThreadId>.jsonl` |
| session id, cwd | that file's first line `{type:"session", id, cwd}` |
| lead model + context | parent file: last `model_change`, last assistant `message.usage` |
| agent spawned | parent file: `toolResult` `toolName:"Agent"`, `details.{agentId, subagentType, modelName, description}` |
| agent still in its call | parent file: assistant `toolCall` `name:"Agent"` (not `resume`) with no `toolResult` yet; `arguments.{subagent_type, description, prompt, model}` |
| agent finished | parent file: `custom` `customType:"subagents:record"` `data.{id,status,result,error,startedAt,completedAt}` |
| agent tokens/duration | parent file: `custom_message` `customType:"subagent-notification"` `details.{totalTokens,durationMs,status}` and each of `details.others` |
| agent transcript | child session in `~/.pi/agent/sessions/--<cwd>--/` whose header `parentSession` is the parent file and whose `session_info.name` ends `#<agentId[0..8]>`; else `$TMPDIR/pi-subagents-<uid>/<encodeCwd>/<sessionId>/tasks/<agentId>.output` |
| pending agent transcript | earliest unclaimed child session of this parent whose first user message equals the call's `prompt` and that started at or after the call |
| workflow run | parent file: `toolResult` `toolName:"SubagentWorkflow"`, `details.taskId`, `Script:` line → task dir |
| workflow meta | `<runId>.workflow.js` `export const meta = {…}` (`name`, `description`, `phases[].title`, `phases[].detail`) |
| workflow progress | `<runId>.workflow.jsonl` lines `{index, ok}`, deduped by index; a partial last line is skipped |
| workflow finished | `subagent-notification` whose task id is the run id; `details.resultPreview` is the result shown |
| workflow children | child sessions of this parent not owned by an `Agent` spawn or pending call, attributed to the latest run whose window (start → end, or now) contains their first line |

A foreground `Agent` call (`run_in_background: false`) writes its `toolResult`, and so the agent id, only when the
agent finishes. Until then the agent is listed from its `toolCall` as `pending`, with the tool-call id as `agentId`
and `callId`; once the result lands `agentId` becomes the real id and `callId` stays, so the panel keys views and
cards on `agentKey` (`callId ?? agentId`). A pending agent gets no `Steer…`/`Follow up…`: both need the real id, and
the lead is blocked inside the call.

Status, agent: record/notification `completed` or `steered` → done/needs-look by report; `error|stopped|aborted` →
failed; transcript written <90s ago → running; last assistant turn ended → done/needs-look; else unknown.
Workflow child: turn ended → done/needs-look; written <90s ago while the run is unfinished → running; else unknown.
Workflow: notification `completed` → done; failed statuses → failed; journal or a child written <90s ago → running;
else unknown.

Known limits: workflow children carry no label or phase on disk, so they are titled by their prompt's first line and
are not grouped by phase; phases called only through `phase("…")` and not declared in `meta.phases` are not shown;
two concurrent workflows in one thread can mix children; a run killed with pi shows `unknown` once idle >90s, and
so does a foreground `Agent` call whose lead was killed before it returned. (Replaces: foreground agents were not
shown until their call returned.)

## Files

```
package.json            id/name/description, scripts typecheck + test
app.tsx                 definePluginApp: header action + panel action (both id "pi-subagents")
server.ts               createPlugin(store, now): rpc threadAgents; per-thread incremental event fold
src/contract.ts         zod schemas (Step, FileChange, AgentStatus, Agent, Workflow, ThreadAgents) + rpcContract; agentKey
src/events.ts           fold thread/identity → providerThreadId
src/piSession.ts        pure parser of pi session / .output jsonl; summarizeTool, changesFromArgs, contextWindow
src/parent.ts           pure line-at-a-time fold of the parent session (spawns, pending Agent calls, records, notifications, workflow launches)
src/workflow.ts         pure parseMeta(js), parseJournal(jsonl)
src/assemble.ts         pure join → { agents, workflows }; deriveAgentStatus, ownsAgent; pairs pending calls with child sessions by prompt
src/sessions.ts         fs store: tails the parent file, indexes child sessions, reads task dirs, caches by size:mtime
src/text.ts             firstLine
src/ui/format.ts        duration, elapsed, kTokens (kit formatTokens, "–" when unknown), clock, shortModel
src/ui/live.ts          liveState
src/ui/activity.ts      activitySummary
src/ui/useThreadAgents.ts  polling hook (2s while anything runs, else 15s; drops stale responses), useNow
src/kit/                shared UI primitives synced from bb/kit/src (do not edit here)
src/ui/status.tsx       STATUS_OF (AgentStatus → kit Status), WORD, AgentStatusWord
src/ui/details.tsx      LiveText (live label + time in flight)
src/ui/AgentCard.tsx    AgentCard({ agent, title?, now, onOpen })
src/ui/WorkflowCard.tsx WorkflowCard({ workflow, children, now, onOpen }), WorkflowWords, agentProgress
src/ui/SubagentList.tsx SubagentList({ data, now, onOpen(view) })
src/ui/WorkflowParts.tsx PhaseList, PhaseTrail, AgentTicks, inStartOrder
src/ui/WorkflowView.tsx WorkflowView({ workflow, children, now, onBack, onOpenAgent }): distinct sibling titles, ResultBody
src/ui/TranscriptView.tsx  TranscriptView({ agent, now, onBack }): PromptWell, ActivitySummary, steps, report, actions
src/ui/SubagentsPanel.tsx  View = list | workflow(runId) | agent(agentId, from: View); renders the views above
src/ui/HeaderPill.tsx   PANEL_ACTION_ID, pill
test/fixtures/          trimmed real pi files: parent session, child sessions, an .output file, a workflow run
```

## Trace: one workflow child's tokens on its card

pi-subagents' workflow runtime spawns a child; pi writes `~/.pi/agent/sessions/--<cwd>--/<ts>_<uuid>.jsonl` with
header `parentSession` = `~/.bb/pi-bridge-sessions/pi_X.jsonl`, then assistant lines with `message.usage` → the
panel polls rpc `threadAgents({ threadId })` → the server folds bb events → `providerThreadId = pi_X` →
`store.readThread("pi_X")` tails the parent file (a new `SubagentWorkflow` toolResult → `WorkflowLaunch{ runId,
scriptPath, at }`), lists the child dir, reads the new file's header (parentSession matches) and parses it
(`PiTranscript.totalTokens` sums input + output + cacheWrite per call) → `assemble` finds no spawn owning it, sees
`firstAt` inside the run's window → `Agent{ workflowId: runId, totalTokens, steps }` → `SubagentList` counts it in the
`WorkflowCard`'s `k/n agents`; opening the card → `WorkflowView` renders its `AgentCard`: `162.3k tokens  44 tool uses`.

## Tests (vitest)

- `piSession`, `parent`, `workflow`, `assemble`, `sessions`, `server`, `events` — against the real pi fixtures and
  synthetic lines.
- `format.test.ts` — `shortModel`, `duration`, `elapsed`, `kTokens`.
- `live.test.ts` — Starting… / in flight / Thinking….
- `activity.test.ts` — grouping, distinct files, singulars, failures.
- `panel.test.tsx` — card text, ordering and status words, list → transcript → back, list → workflow → child
  transcript → workflow → list, literal prompt, prompt clamp and copy, activity expansion, report-opening text
  step left out, failed children in words, sibling titles, JSON result rows, `Steer…`/`Follow up…` drafts with
  the agent id, no actions on workflow children, empty state, header pill labels, polling races.
