# Ledger

**Last compared:** `49dd158` (2026-10-18, upstream changes since `d81f3a1` only; no whole-pair review, no candidates). Matt's paths below are relative to `mattpocock-skills/skills/skills/`.

## Counterpart map

| Ours | Matt's |
|---|---|
| `skills/code-review/`, `agents/spec-reviewer.md`, `agents/standards-reviewer.md` | `engineering/code-review/` |
| `skills/codebase-design/` | `engineering/codebase-design/` |
| `skills/diagnosing-bugs/` | `engineering/diagnosing-bugs/` |
| `skills/domain-modeling/` | `engineering/domain-modeling/` |
| `skills/grill-me/` | `productivity/grilling/` (his `grill-me` is an alias for it) |
| `skills/pr/` | `engineering/pr/` |
| `skills/prototype/` | `engineering/prototype/` |
| `skills/research/` | `engineering/research/` |
| `skills/tdd/` | `engineering/tdd/` |
| `skills/to-issues/` | `engineering/to-tickets/` |
| `skills/to-prd/` | `engineering/to-spec/` |
| `skills/wait-what/` | `productivity/wait-what/` |
| `skills/wayfinder/`, `extensions/wayfinder/*.md` | `engineering/wayfinder/` |
| `skills/writing-for-agents/` | `productivity/writing-for-agents/` |
| `skills/issue-tracker.md` | `engineering/setup-matt-pocock-skills/issue-tracker-local.md`, `triage-labels.md` |
| `extensions/issues/orchestrate.md`, `agents/issue-*.md` | `engineering/implement-spec/`, `engineering/implement/` |

Ours only: `skills/bug-hunt/`, `skills/review-walkthrough/` (replaced `review-map`), `skills/show-me/` (HumanLayer's, MIT), `agents/{Explore,Plan,general-purpose,general-purpose-light,general-purpose-medium}.md`, `templates/CODING_STANDARDS.md`, `extensions/paste-detector/README.md`, and the extensions' TypeScript (code, nothing to pair).

No counterpart for Matt's `productivity/handoff/`: implementers don't hand off. Each issue gets one implementer, and repairs go to `issue-fixer`. Replaced (2026-11-12) the `## In Progress` handoff entries written from `issue-tracker.md`'s handoff format.

## Accepted divergences

### Platform

- **No `agents/openai.yaml`** anywhere: Codex UI metadata; pi reads only `SKILL.md` frontmatter.
- **"Invoke the `x` skill" / "read `~/.pi/agent/skills/x/SKILL.md`" instead of "call the Skill tool"**: pi has no Skill tool.
- **One model-invoked `grill-me` instead of `grilling` plus a `grill-me` alias**: pi has no Skill tool to make the alias hop, and wayfinder invokes `grill-me` by name.
- **Read `~/.pi/agent/skills/issue-tracker.md` instead of "provided to you / run `/setup-matt-pocock-skills`"** (`code-review`, `to-prd`, `to-issues`, extension prompts, `issue-*` agents): the tracker is one global local-markdown file; there is no setup skill. `code-review` drops the GitHub/GitLab reference examples for the same reason.
- **`to-prd` and `to-issues` are model-invoked**: wayfinder hands off to them. Named for PRDs and issues because "tickets" means wayfinder tickets in `issue-tracker.md`.
- **`to-prd` writes `.scratch/<feature>/PRD.md`, no triage label**: the PRD is not an issue, and there is no `ready-for-agent` status.
- **`to-issues` sizes issues to be planned and implemented in one context window each**: issues start at `needs-plan`.
- **`issue-tracker.md`: YAML frontmatter, `needs-plan → ready-to-implement → done`, wayfinder tickets in `tickets/` with `type`/`status`/`blocked-by`/`claimed` frontmatter**: `extensions/issues/index.ts` and `extensions/wayfinder/index.ts` parse these fields; the orchestrator routes issues by status and the wayfinder picker picks prompts by ticket type. Replaced (2026-11-12) the four-state lifecycle with `in-progress`, whose only reader was the resuming implementer.
- **Implementation is the `/orchestrate` extension template plus `issue-*` agents, not skills**: the command builds the batch from the issue files, and pi subagent types carry each role's model and prompt.
- **`diagnosing-bugs`: the user runs the HITL script, not the agent** (rung 10, the Agent-runnable check, the script's header): pi's bash tool has no stdin, so the template's first `read` exits 1. The agent copies and edits it; the user pastes back the `--- Captured ---` block.
- **`code-review` step 3 says `run_in_background: false`** where Matt says "in the foreground": pi's Agent tool defaults to background, so aggregation would otherwise start before the reports exist.
- **`code-review` has no "search for every standards file" step**: `standards-reviewer` gathers the guidelines itself (searches, names `CODING_STANDARDS.md`/`CONTRIBUTING.md`, reads each in full).
- **No sub-issues, native blocking edges or "omit Blocked by" in `to-issues`; no triage-label or `#<n>`-placeholder rules in wayfinder**: the local tracker has no labels, edges or auto-linking.
- **Comment rules restated in `issue-implementer` / `issue-review-fixer`**: they run with `prompt_mode: replace`, which drops `AGENTS.md` (pi-subagents README).

### Decisions

- **The glossary is `GLOSSARY.md`, written by `domain-modeling`** (adopted as-is from Matt). Every reader names it; wayfinder grilling and charting invoke `domain-modeling` beside `grill-me`. Replaced the earlier `CONTEXT.md` / "the project's domain glossary" wording, which had no writer.
- **No prototype code reaches main.** A prototype is a spec written in code: the winner is rebuilt from the written-down decision or design transcript, never ported. Lives in `prototype/{SKILL,LOGIC,UI}.md` and `issue-tracker.md` "Decisions prose cannot carry" (which `to-prd` and `to-issues` point at). Reverses Matt's "fold any validated decision into the real code" and his prototype-snippet exception; introduced after an implementer read "none of its code ships" as "none of its classes matter" (04375b2, 754d441).
- **`/goal` removed**: the user no longer uses it.
- **`/issue` removed; `/orchestrate` is the only execution entry point**, for one issue or many. Interactive planning (`needs-plan.md`), human approval before commit and the `issue-handoff` skill went with it; the implementer's process moved from the `ready-to-implement`/`in-progress` prompts into `issue-implementer.md`. Replaced the earlier `/issue` + `/orchestrate` split, judged not worth its complexity.
- **Wayfinder claiming is written, and shown rather than hidden.** Each ticket prompt sets `claimed` first; the picker marks claimed tickets and keeps them selectable, since a crashed session never releases its claim. Matt's frontier excludes claimed tickets. Replaced the unused optional `claimed` field.
- **Research tickets close in a research run, and decisions cite them.** The `research-run` workflow reads every open research question of a map in rounds, follows the new questions findings raise in waves, and one writer closes and creates the tickets; any session may start research instead of guessing an outside fact, and recommendations link the findings they rest on. Replaced (2026-10-31) "research tickets close with the human": across nine tickets that step never changed an answer and held decisions for days. Matt closes research tickets AFK, with no follow-up research.
- **`AGENTS.md` Debugging points at `diagnosing-bugs` instead of stating its own rules.** The user adopted Matt's process over ours. Replaced three bullets (instrument before fixing; done when the symptom is gone in the running system; never close as unreproducible against synthetic data).
- **`diagnosing-bugs` deletes throwaway harnesses, never keeps them in a debug location**: no prototype code reaches main (above). Matt allows "moved to a clearly-marked debug location".
- **`diagnosing-bugs` records a missing seam in the commit message**: Matt's "Flag this for the next phase" pointed at Cleanup, which never acts on it.
- **Wayfinder "work through the map" step 3 does not say the type is read from frontmatter** (Matt's 8295b8e: "Read the label, not just the body"): the picker already selects the per-type prompt from `ticket.type`; the user judged the picker-less gap not worth the words.
- **`/orchestrate` runs serially, not in parallel worktrees.** The user: serial has caused no problems, and it is what lets each issue be checked green and committed alone. It does work the `## Blocked by` frontier as Matt's `implement-spec` does.
- **No per-feature findings file between planners.** Each `issue-planner` starts from the issue, its brief and the code. Replaced (2026-11-11) the planner-only `.scratch/<feature>/context.md`, rewritten per issue and read by no implementer (itself a replacement for agent-written observations under an `## Unreviewed` fence): an audit of ~70 planner transcripts found it did not reduce planner search, duplicated earlier issues' plans, carried stale entries about planned-but-unbuilt code, and forced planners to run serially.
- **The full suite runs once per issue, in the orchestrator's check.** The implementer is not given test commands: it finds how the repo runs tests and runs those it wrote, changed or judges could have failed, plus whole-area typecheck and lint. Test, typecheck, lint and format failures in the orchestrator's check all go to a fresh `issue-fixer`, up to two repairs, for issues and for review fixes alike. Replaced (2026-11-12) resumed-implementer routing for test failures and one repair per issue: the one time the one-repair halt fired, a second attempt fixed it (`.scratch/workflow-pruning/tickets/13-cut-list-orchestration.md`). The routing it replaced had itself replaced (2026-11-11) the implementer's own end-of-run full suite run and fixer-for-everything repair: a transcript audit of ~200 implementer runs found the suite ran twice per implementer run (4–16 min each, with 120 s bash timeouts thrashing), and every fixer spawn was for lint/typecheck the implementer had run only on its own files.
- **`to-prd` has no module sketch, signature rule or seams-under-test checkpoint**, which Matt's `to-spec` keeps: the user never checked those checkpoints, and the planner chooses seams per issue (`.scratch/workflow-pruning/tickets/19-cut-list-plan-and-issue-structure.md`).
- **`to-issues` shows a size estimate per slice (~N files / ~N changed lines, flagged past ~3 files or ~100 lines) and has no missing-seam stop** (`.scratch/workflow-pruning/tickets/19-cut-list-plan-and-issue-structure.md`).
- **Wayfinder's plan-don't-do has no override**: work inside a map happens only through `task` tickets. Matt keeps the Notes override; here it let an agent write its own override and change real code (`.scratch/workflow-pruning/tickets/12-cut-list-wayfinding.md`).
- **Charting has a single stop for the briefing and the approaches**, so the user answers once (`.scratch/workflow-pruning/tickets/12-cut-list-wayfinding.md`).
- **Research reads for 2 rounds by default, research gists go under the map's `## Findings`, and user/experiment gaps enter Not yet specified only when they name the decision they serve** (`informs`): 39 such gaps no decision needed blocked a handoff (`.scratch/workflow-pruning/tickets/12-cut-list-wayfinding.md`).
- **Issues use three states (`needs-plan → ready-to-implement → done`) and have no handoff entries** (`.scratch/workflow-pruning/tickets/19-cut-list-plan-and-issue-structure.md`).
- **`issue-fixer` takes every red check, up to two repairs, for issues and for review fixes**; a review fix is reverted only if still red after that (`.scratch/workflow-pruning/tickets/13-cut-list-orchestration.md`).
- **The implementer is not given test commands**: it finds them and runs what its change could break; the full suite stays the orchestrator's check. The user's preference (`.scratch/workflow-pruning/tickets/13-cut-list-orchestration.md`).
- **Before-merge actions are reported**: the planner lists actions a human must take before merging or deploying, and the final report carries them under each issue (`.scratch/workflow-pruning/tickets/13-cut-list-orchestration.md`).
- **Settled shapes are binding for the implementer and the spec reviewer**: the implementer reads them from the issue's Description only, and the spec reviewer reports a departure under (c) Wrong, quoting the shape (`.scratch/workflow-pruning/tickets/19-cut-list-plan-and-issue-structure.md`).
- **One implementer per issue; no implementation slices.** One planner, one implementer, one check and one commit per issue. An issue too big for one implementer (well over ~200k tokens read and written) is a planner stop recommending a split into smaller issues, for the user to apply. Replaced (2026-11-11) the planner's per-issue slice list with a fresh implementer and a commit per slice, sized by the "~5 files / ~5 new tests" rule and a 120k-context framing: the same audit found implementers peaked at ~55–80k (max 177k) of a 1M window with no compactions, while each extra slice re-read half the previous one's files and re-ran the suite (one 7-slice issue spent 185k tokens re-orienting vs ~88k for the whole issue).

Behaviour Matt lacks, kept because it changes what the agent does:

- `grill-me`: the stated-answer-with-veto paragraph and ✅ round line; the "present the settled tree" closing gate.
- `wait-what`: "This is not approval" — a re-pitch never passes a gate the skill was waiting at.
- `tdd`: "Every test must be able to fail"; seams come from the plan, confirmed with the user only where it names none, and in an unattended run a missing seam is a stop; the green run is a filter, the spec review the verdict; description without "refactor" (the body excludes it); positive `mocking.md`.
- `to-prd`: `from-map.md` branch, settled seam shapes carried verbatim, the map's Findings cited. Replaced (2026-11-12) the module sketch, signature-for-unsettled-interfaces, the checkpoint and "seams under test" in the template.
- `to-issues`: PRD read, user-story coverage line, plain-bullet acceptance criteria, a size estimate per slice in the quiz. Replaced (2026-11-12) the missing-seam stop and checkbox criteria.
- `issue-tracker.md`: issue template as the one shared source (Replaced (2026-11-12) the handoff format, now gone); `## Resolution` with assets and seam exception; supersede-not-rewrite for closed tickets.
- `orchestrate` + `issue-*` agents: per-issue planner with stop bar, orchestrator-run full checks with up to two `issue-fixer` repairs for issues and review fixes, carry-over set recorded and reported but never a halt, chunked review with findings as leads, sentinel replies (`STOPPED:` from planner and implementer), before-merge actions in the final report. Replaced (2026-11-12) one routed repair (resumed implementer or fixer), the carry-over collision halt and the commit-time leakage check (about 219 runs, 0 matches).
- `prototype`: switch back to the starting branch; design transcript; embedded/standalone naming; trimmed duplicates of the branch files.
- `wayfinder`: local-markdown map with PRD as default destination; `seam` tickets; briefing, approach and premises; one question per ticket; split-don't-resume; per-type prompt guardrails; handoff step; tasks never become issues.
- Shorter descriptions in `research` and `writing-for-agents` (the latter covers agent prompts and pointer docs, which its body names).

## Open from the last session

Deferred by the user to a later session (the 2026-10-18 session pulled upstream changes only and deferred these again):

- `improve-codebase-architecture`, reviewed 2026-10-01 and deferred again. Open questions: Matt's exit is grilling then `/to-spec` in the same conversation, but our `to-prd` leaves out the per-file outline AGENTS.md requires for restructures (route it through `to-prd` or `issue-tracker.md`'s "Decisions prose cannot carry"?); whether the picked candidate is rendered like a wayfinder `seam` ticket, which would move that method from `extensions/wayfinder/seam.md` into `codebase-design`; a pointer from `codebase-design`'s body, since its description claims "find deepening opportunities".
- Candidates: `grill-with-docs`, `retro`, `to-questionnaire`, `wizard`, `ask-matt`, `triage`, `teach`, `git-guardrails-claude-code`, `migrate-to-shoehorn`, `scaffold-exercises`, `setup-pre-commit`, `claude-handoff`, `loop-me`, `setup-ts-deep-modules`, `writing-beats`, `writing-fragments`, `writing-shape`, `chief-of-staff`. An earlier reviewer recommended adopting the first three and `pr` (since adopted) (`retro` user-invoked) and rejecting the rest.

## Not adopted
