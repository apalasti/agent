# Ledger

What `skills/` takes from Matt Pocock's skills, and every line where it differs. Both Claude Code (`claude/setup.sh`) and pi (`pi/setup.sh`) install this one set.

The pi forks that used to live in `skills/` were retired on 2026-12-08; this set replaced them for pi too. This ledger also replaced the pi forks' own ledger, `.agents/skills/compare-with-matt/LEDGER.md`.

**Baseline:** `mattpocock-skills/skills` @ `5863806` (the `# baseline` line in `skills.map`). Matt's paths below are relative to `mattpocock-skills/skills/skills/`.

**Rule:** Matt's text is the default. A difference stands only if it is listed here with its reason. Edits never reflow Matt's lines, so `./diff.sh [name]` shows exactly the hunks below and nothing else.

Edit IDs come from the 2026-11-21 review of the pi forks (then in `skills/`, now retired) against Matt's. Edits were copied word for word from those forks unless marked *adjusted*.

## Identical to Matt's

| Ours | Matt's |
|---|---|
| `codebase-design/` | `engineering/codebase-design/` |
| `diagnosing-bugs/` | `engineering/diagnosing-bugs/` |
| `domain-modeling/` | `engineering/domain-modeling/` |
| `grill-me/` | `productivity/grill-me/` (user-only alias that calls `grilling`) |
| `implement/` | `engineering/implement/` |
| `triage-labels.md` | `engineering/setup-matt-pocock-skills/triage-labels.md` (the tracker cites it) |
| `wait-what/` | `productivity/wait-what/` |
| `writing-for-agents/` | `productivity/writing-for-agents/` |

`diagnosing-bugs` keeps Matt's agent-run HITL script (rung 10). Claude Code's Bash tool may not give the script's `read` a stdin. If it fails in practice, re-adopt pi's D1 (the user runs the script and pastes back the `--- Captured ---` block).

`implement` keeps Matt's call to the Skill tool with "code-review", which resolves to Claude Code's built-in `/code-review`, not `review-since`.

## Tracker

The issue tracker is fixed: local markdown in `.scratch/`, as Matt's `issue-tracker-local.md`, vendored as `skills/issue-tracker.md` and installed at `~/.claude/skills/issue-tracker.md`, the way pi does it. `setup-matt-pocock-skills` is not adopted.

- **TR1, every skill that reads the tracker** (`wayfinder`, `to-spec`, `to-tickets`, `implement-spec`, `review-since`): Matt's "The issue tracker … should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." becomes "Read `~/.claude/skills/issue-tracker.md` in full first: the issue tracker is local markdown in `.scratch/`." In `wayfinder` only that sentence of the line changes. `to-tickets` step 5's "the tracker `/setup-matt-pocock-skills` configured" becomes "the tracker in `~/.claude/skills/issue-tracker.md`". Why: there is no setup skill to provide it.

## Modified

### `grilling/` ← `productivity/grilling/`
- **G2, `SKILL.md` round format + paragraph after fact-finding:**
  - Adds a `✅ **<title>**: <the answer the facts decide>. Evidence: … Say so to overrule.` entry to the round format.
  - Adds the paragraph "When the facts alone decide the answer, state it with its evidence and let the user veto it…", ending with Matt's "The _decisions_ are the user's" sentence.

  Why: questions the facts settle aren't handed to the user to decide.
- **G3, `SKILL.md` fact-finding paragraph replaced:**
  - Before asking, name what the question takes for granted.
  - Check each unchecked assumption with a sub-agent, and hold the question until it reports.

  Matt only holds questions downstream of a running lookup. Why: a question built on an unchecked assumption is a guess handed to the user. *Adjusted:* keeps Matt's later "with a fresh context window" (upstream `7739eae`), which the pi fork predates.

### `research/` ← `engineering/research/`
- **R3, `SKILL.md` step 4 added:** read in rounds, follow the open gaps, stop after 2 rounds, end the note with the answer and the gaps still open. Why: one pass leaves gaps nobody records.

### `tdd/` ← `engineering/tdd/`
- **T3, `SKILL.md` "What a good test is":** "A good test is integration-style and reads like a specification".
- **T5, `SKILL.md` new section "## Every test must be able to fail" before Anti-patterns:**
  - A test must carry an assertion able to contradict the code; name the production change that would make it fail, or delete the test.
  - Lists the kinds of test that fail this bar: fixture echoes, round trips through a matched pair, subsumed tests, framework guarantees, assertions that match nothing.
  - Two habits: hostile fixtures, and checking subsumption before adding a tier.

  *Adjusted:* the fork's Tautologies bullet is left out, because Matt's own "Tautological" anti-pattern already covers it.
- **T7, `SKILL.md` Horizontal slicing bullet:** each tracer bullet is "taken from the behaviour the plan or spec asks for, not shaped by the code the last cycle wrote". Matt's version is "responds to what the last cycle taught you". Why: tests follow the spec, not the code just written.

### `prototype/` ← `engineering/prototype/`
- **P1, no prototype code reaches main.** A prototype is a spec written in code. The real code is built later from the written-down decision, never ported. Matt folds the validated module or winning variant into the real code.
  - `SKILL.md` rule 6: first paragraph replaced.
  - `LOGIC.md`: heading "portable module" → "pure module"; the step 2 module line; the "Pick whichever shape" line; step 5's logic-specific mapping.
  - `LOGIC.md` Don'ts, *adjusted* to match P1 (the fork had dropped these lines):
    - "no longer liftable" → "its rules can no longer be read off it on their own".
    - "Don't ship the HTML shell…" → "Don't ship any of it into production…".
  - `UI.md`: step 7 says every variant, the winner included, goes to the throwaway branch, which removes Matt's sub-shape fold-in bullets; the anti-pattern "Promoting the prototype directly…" → "Porting the winning variant into production…".

  Why (pi ledger): an implementer read "fold the validated decision in" as licence to port prototype code.
- **P2, `SKILL.md` rule 6, second paragraph:** switch back to the starting branch before anything else, so throwaway commits never become ancestors of shipped work.
- **P3:**
  - `SKILL.md` rule 7: write a design transcript at `.scratch/<effort-slug>/design/<slug>.md` when a prototype settled a design.
  - `UI.md` new step 6 "Transcribe the winner": per element, record placement, emphasis and sizing, copy, and states. The test is whether an implementer could build it without opening the prototype. Matt's capture step becomes step 7.

  Why: prose downstream can't carry pixels, so unwritten details get dropped.

### `pr/` ← `engineering/pr/`
- **PR1, `SKILL.md` procedure added:**
  - Before Matt's template: write for the checked-out branch against the default branch; "## 1. Read the diff" (git commands, then the What/How/Proof done-test, and ask rather than invent a rationale); "## 2. Write the description".
  - After the template: the title line, and "Show the title and description… wait for an explicit go-ahead before opening or updating the PR."

  Why: the description comes from the diff, and nothing is opened without approval. Matt's description line is kept (PR4 not taken), so the skill triggers on writing a PR body.
- **PR2, `SKILL.md`:** the `## Merge Danger` block is removed from the template, and the `### Merge Danger` section is removed. Why: your call.

### `wayfinder/` ← `engineering/wayfinder/`
Wayfinder decision tickets live in `wayfinder/`, apart from implementation tickets in `issues/` (WF1a, see `issue-tracker.md`).

- **WF5, `SKILL.md` `seam` ticket type:**
  - The label line's type list gains `seam`.
  - New **Seam** bullet under Ticket Types: an interface question, resolved by rendering two candidates (one minimal), each with its shape as code, its call sites or access patterns, a one-line description and the deletion test; the resolution is the chosen shape as code. Second paragraph: the expensive-to-reverse bar; anything below it belongs in an implementation ticket's plan.
  - The **Grilling** bullet adds: park shape questions instead of settling them; at close, each one that meets the seam bar graduates as a seam ticket.

  Why (pi ledger): shapes settled in prose get reversed once the call sites exist. *Adjusted:* condensed from pi's `extensions/wayfinder/seam.md` and `grilling.md` into Matt's bullet format; pi's em-dashes became colons.
- **WF7, `SKILL.md` chart step 2:** ends with "Otherwise show the user the decisions and the fog you found, and **stop** until they approve the shape." Why: the user corrects the frontier before any file exists, while a correction is cheap. *Adjusted:* this is the only one of pi's charting stops taken (the destination confirm and the briefing/approaches stop belong to WF6).
- **WF8, `SKILL.md` new `## Research` section before Fog of war, and work step 3:**
  - Research section, pi's text without the `research-run` paragraph: any session opens a research ticket instead of guessing an outside fact, and blocks the decision on it; a recommendation gives its findings with their strength, the strongest point against it, what would change it, and "my own inference" where there is no finding.
  - Work step 3 gains: read the findings this ticket depends on before recommending; when the decision hangs on an unresearched fact, create the research ticket, block on it, fire a research subagent, and settle the rest meanwhile.

  Why (pi ledger): plain explanations get wrong recommendations accepted. *Adjusted:* step 3's "start a research run" became "fire a research subagent as in charting step 5".
- **WF9, `SKILL.md` map template and Research section:** the template gains `## Findings` (one line per closed research ticket). A gap only the user or an experiment can close goes into **Not yet specified** only when a decision on the map needs it, and names it. Why (pi ledger): 39 gaps no decision needed blocked a handoff. *Adjusted:* the template line uses Matt's `(link)` placeholder; the gap rule, from pi's `research-run` paragraph, sits as its own paragraph in the Research section.
- **WF10, `SKILL.md` chart step 5:** when the research subagents report, open a research ticket for each open gap a map decision needs, and fire one more wave, at most 2 waves. Why (pi ledger): Matt has no follow-up research. *Adjusted:* pi's `research-run` workflow is replaced by a second wave of Matt's research subagents.
- **WF18, `SKILL.md` Prototype bullet:** the prototype is linked under `## Assets`, with the design transcript when the answer settled a design; the resolution is the design or behaviour the user chose, never the prototype's code. Why: ties to P1 and P3 (no prototype code reaches main).
- **WF19, `SKILL.md` chart step 5:** research findings are saved to `.scratch/<effort>/research/<slug>.md` and linked from the ticket's `## Assets`, instead of a pushed throwaway `research/<name>` branch. Why: the tracker is local, so the notes stay beside the map, where `to-spec` cites them. *Adjusted:* written for Matt's step, pi has no counterpart sentence.

### `issue-tracker.md` ← `engineering/setup-matt-pocock-skills/issue-tracker-local.md`
- **TR1:** see Tracker above (this is the file it points at).
- **WF5, Child ticket line:** the `Type:` values gain `seam`.
- **WF1a, Child ticket and Frontier lines:** decision tickets live in `.scratch/<effort>/wayfinder/NN-<slug>.md`, not `issues/`. Why: the effort and the feature usually share a slug, so `to-tickets` numbering from `01` in `issues/` collides with the decision tickets and `implement-spec` would take resolved decisions as its frontier. *Adjusted:* the part of pi's WF1 that prevents the collision; Matt's `map.md`, `Type:`/`Status:` lines and body format are kept, and the folder is `wayfinder/` rather than pi's `tickets/`.
- **TR2, Conventions:** new line "An implementation issue is closed by setting `Status: done`; it is unblocked when every ticket its `Blocked by` lists is `done`." Why: Matt's local tracker defines closing only for wayfinder tickets, so `implement-spec`'s "resolve the ticket the way the issue tracker closes work" and its frontier had no state to check. `done` is pi's final status.
- **WF9, Resolve line:** a `research` ticket's gist goes to the map's `## Findings` instead of Decisions-so-far.
- **WF15, Wayfinding operations:**
  - New **Ticket body** bullet: `## Question` / `## Assets` / `## Resolution`; assets are linked, never pasted (research notes under `research/`, prototype branches, design transcripts under `design/`).
  - **Resolve** writes the answer into `## Resolution` (Matt appends an `## Answer` heading).
  - New **Seam resolution** bullet: the shape as code, plus the rejected candidate and one line on why it lost.
  - New section "## When a decision is reversed later": add `> Superseded by <link>` on top of the old resolution and record the new decision in a new ticket, or in the spec after hand-off.

  Why (pi ledger): reversals are recorded, not rewritten; the reason the first answer was wrong is usually the most useful part. *Adjusted:* pi's PRD wording and "Handed off banner" are dropped because WF14 wasn't taken; its em-dash became a colon; the reversal section is `##`, like Matt's other sections.
- **S5/TK4, new section "## Decisions prose cannot carry"** after "publish to the issue tracker", copied from pi ("PRDs" → "Specs"): a settled interface is carried as its shape, verbatim; a prototype is never a source of code, so a design is carried by its transcript and a behaviour as rules. Why (pi ledger): reverses Matt's prototype-snippet exception after an implementer read "none of its code ships" as "none of its classes matter".

### `to-spec/` ← `engineering/to-spec/`
- **S2, `SKILL.md` frontmatter:** `disable-model-invocation: true` dropped. Why (pi ledger): wayfinder hands off to it.
- **S3, `SKILL.md` + new `from-map.md`:** one line after TR1, "If a wayfinder map exists for this effort, read [from-map.md](from-map.md) and follow it first." `from-map.md`: read `map.md` and every resolved ticket in `wayfinder/`; carry seam shapes verbatim, cite prototype design transcripts as binding, cite Findings and research notes. Why: the map's decisions are on disk, resolved in sessions this one never saw. *Adjusted:* pi's `from-map.md` with `MAP.md` → `map.md`, PRD → spec, and "every resolved ticket in `wayfinder/`" (WF1a).
- **S5, `SKILL.md` Implementation Decisions:** Matt's prototype-snippet "Exception:" paragraph becomes "Exception: the decisions the issue tracker's **Decisions prose cannot carry** lists." *Adjusted:* keeps Matt's "Exception:" lead, since his line above already says no paths or code. Why: as S5/TK4 in `issue-tracker.md`.

### `to-tickets/` ← `engineering/to-tickets/`
- **TK5, `SKILL.md` frontmatter:** `disable-model-invocation: true` dropped. Why (pi ledger): wayfinder hands off to it.
- **TK1, `SKILL.md` step 1:** "If the feature has `.scratch/<feature-slug>/spec.md`, read it in full." Why: `to-spec` writes the spec there.
- **TK3, `SKILL.md` step 4 quiz:** a **Size** bullet, "~N files / ~N changed lines, flagged when past ~3 files or ~100 changed lines. This is information for the user, not a rule." Why (pi ledger): the user sees each slice's size before approving.
- **TK4, `SKILL.md` local ticket template and closing line:**
  - "What to build" opens with a link to the spec (`../spec.md`).
  - Acceptance criteria are plain bullets, not checkboxes.
  - The closing "avoid … Exception:" line becomes "In either form, leave out file paths and code, except for the decisions the issue tracker's **Decisions prose cannot carry** lists; a design transcript covering a surface this ticket builds is always linked."

  Why: as S5/TK4 in `issue-tracker.md`. *Adjusted:* keeps Matt's "In either form," lead and says "ticket" for pi's "slice".

### `implement-spec/` ← `engineering/implement-spec/`
*Adjusted* throughout: pi's `/orchestrate` template is condensed into Matt's step list; its fixer loop, stop replies, preflight and report format are not taken (IS3, IS6 to IS8).

- **IS1/IS4, goal line and concurrency line:** the spec is implemented on the **current branch**, one commit per ticket; tickets run **one at a time**, never two implementer subagents in parallel (replaces "run in the background for maximum concurrency"). Why (pi ledger): serial has caused no problems, and it is what lets each ticket be checked green and committed alone.
- **IS4, step 3:** record the starting commit and every path `git status --porcelain` lists; that uncommitted work is the user's, never staged, committed or reverted. Replaces the integration branch and draft PR. Why: the user keeps in-flight work in the tree.
- **IS1/IS2, step 4:** for the next frontier ticket, a fresh **planner subagent** writes the ticket's plan under `## Plan`, then a fresh **implementer subagent**, in this checkout, calls the Skill tool with `tdd`. Replaces per-ticket worktrees. Why (pi ledger): a plan per ticket, settled with the code in front of it, is where below-the-seam-bar shapes get decided.
- **IS4, step 5:** commit the implementer's paths only, with an explicit `git add -- <paths>`, then resolve the ticket. Replaces the merger subagent. Why: `git add -A` would sweep in the user's changes.
- **IS4, step 6:** take the next frontier ticket and repeat from step 4, reviewing each chunk as it ends. Replaces "kick off more implementer subagents … maximum concurrency", which contradicts serial runs.
- **IS5, step 7, review per chunk:** a chunk ends at the last ticket or when the next ticket works in a different area; call `review-since` from the chunk's start commit with the chunk's tickets as the spec; one fresh implementer fixes the findings, committed as in step 5. Replaces one `code-review` at the end. Why (pi ledger): related tickets reviewed together let the review see what each one built on the last.
- **IS9, step 7:** also call `codebase-design` and check the chunk's changes for shallow modules and misplaced seams. Why: user request 2026-11-21.
- **IS4, step 8:** report the commits and the undo, `git reset --soft <start>`; step 9 (worktree cleanup) removed. Why: `--soft` rewinds the commits and keeps every file, including the user's.

### `review-since/` ← `engineering/code-review/`
- **CR1, `SKILL.md` frontmatter:** `name: review-since`. Why: avoids the collision with Claude Code's built-in `/code-review`. `agents/openai.yaml` is unchanged.
- **TR1:** see Tracker above.

## pi divergences not carried over (Matt's text kept)

They lived in the retired pi forks; left out here to test whether they're needed.

| ID | pi divergence |
|---|---|
| G1 | grill-me: one model-invoked skill renamed `grill-me`, no alias (dropped 2026-11-21 after first being adopted; Matt's `grilling` + `grill-me` alias pair is used instead) |
| G4 | grilling closing: "present the settled tree" |
| W1 | wait-what: "This is not approval…" |
| W2 | wait-what: drops the `GLOSSARY-MAP.md` pointer |
| A1 | writing-for-agents: wider description (agent prompts, reference docs) |
| R1 | research: shorter description |
| R4 | research: wayfinder `research-run` paragraph (pi-only workflow) |
| D1 | diagnosing-bugs: user runs the HITL script (see note above) |
| D2 | diagnosing-bugs: missing seam recorded in the commit message |
| D3 | diagnosing-bugs: throwaway harnesses always deleted |
| T1 | tdd: description |
| T2 | tdd: drops the "this skill is the reference…" intro |
| T4 | tdd: seams taken from the plan, stop when unattended (the `/orchestrate` shape) |
| T6 | tdd: drops the Implementation-coupled anti-pattern |
| T8 | tdd: "green run is a filter, the spec review the verdict" (pi-only reviewer) |
| T9 | tdd: per-cycle checklist |
| T10 | tdd: rewritten `mocking.md` |
| P4 | prototype: sub-shape A/B renamed to embedded/standalone |
| P5 | prototype: trimmed "right shape" examples and Don'ts |
| PR3 | pr: writing rules (why not what, grep each symbol, "None.", Closes/Refs) |
| PR4 | pr: description |
| WF1 | wayfinder: map is `MAP.md`, tickets in `tickets/` with YAML frontmatter. Only the separate folder is taken, as WF1a (`wayfinder/`); the rest is Matt's |
| WF3 | wayfinder: plan-don't-do has no Notes override; work only via `task` tickets |
| WF4 | wayfinder: one question per ticket; a shared question becomes its own blocking ticket |
| WF6 | wayfinder: briefing (`BRIEFING.md`), 2 to 3 approaches with premises, the Premises section, the other charting stops |
| WF11 | wayfinder: Sessions section (split, don't resume; stop when recorded) |
| WF12 | wayfinder: claims written and shown; a claimed ticket stays selectable |
| WF13 | wayfinder: grilling ticket reads back the decision and waits for confirmation |
| WF14 | wayfinder: Reach the destination ("implementation detail" signal, hand-off, banner on the map) |
| WF16 | wayfinder: `task` tickets never become issues |
| WF17 | wayfinder: drops Matt's "Read the label, not just the body" |
| S1 | to-prd: named PRD (`PRD.md`), not spec |
| S4 | to-prd: no seams-to-test sketch or user checkpoint; Testing Decisions is prior art only |
| TK2 | to-issues: quiz shows user stories covered per slice, plus an uncovered-stories line |
| TK6 | to-issues: expand-contract as numbered steps; a batch that can't stay green merges with its neighbour |
| IS3 | orchestrate: full checks after each issue; at most 2 fresh fixers, else halt |
| IS6 | orchestrate: plain-language final report with before-merge actions |
| IS7 | orchestrate: planner or implementer can stop the batch with a question |
| IS8 | orchestrate: preflight (implementable work, blockers covered, no cycles) |

## Matt's skills not adopted

- **Issue-tracker flow:** the wayfinding chain (`wayfinder`, `to-spec`, `to-tickets`, `implement-spec`, `implement`) is adopted against the fixed local tracker (see Tracker). `triage` and `setup-matt-pocock-skills` are not.
- **`code-review`:** adopted as `review-since` (CR1), since the name collides with Claude Code's built-in `/code-review`. The "code-review" mentions in `tdd` and `implement` therefore still resolve to the built-in.
- **`improve-codebase-architecture`, `grill-with-docs`:** not adopted in pi either; still open there.
- **`handoff`, `teach`, `to-questionnaire`, `retro`, `wizard`, `ask-matt`:** not used.
- `in-progress/*` and `misc/*`: not used.

## Skills from this repo (not Matt's)

Their upstream is `local` in `skills.map`, so `./diff.sh` skips them; their hunks are listed here.

### `show-me/` ← the retired pi fork's `show-me/` (HumanLayer's, MIT, as vendored for pi)
- **SM1, new `scripts/render.sh` + one guidance paragraph in `SKILL.md`:**
  - When an answer uses Mermaid, the whole answer is written as one markdown document and piped to `render.sh <slug>`. The terminal reply is the page's path plus one sentence.
  - The script writes `$TMPDIR/show-me/<slug>.html` and opens it in the browser. The page renders the prose with marked, the code with highlight.js, and the Mermaid diagrams with mermaid (pinned CDN versions). It follows the OS dark/light setting, a click toggles a diagram between fit and actual size, and a diagram that fails to parse shows its error.
  - The answer is kept as `<slug>.md` next to the page. To revise it, the agent Edits only the changed parts of the `.md` and runs `render.sh <that .md>`, which rebuilds the page without opening a new tab; the user refreshes. This is for iterating on a plan or proposed changes without rewriting the answer each round.
  - Answers without Mermaid stay in the terminal.

  Why: Claude Code's terminal prints Mermaid as source, and splitting prose (terminal) from diagrams (page) makes them hard to read together. Was Claude-only while pi had its own `show-me`; pi now uses this one too.

## Re-syncing with upstream

1. `git -C mattpocock-skills/skills pull --ff-only`. `./diff.sh` then warns that the clone is past the baseline.
2. For each skill, compare Matt's changes since the baseline (`git -C mattpocock-skills/skills log -p <baseline>..HEAD -- skills/<path>`) with the hunks this ledger lists.
3. Re-copy Matt's dir, re-apply the listed edits, and run `./diff.sh`: only the listed hunks may remain.
4. Bump `# baseline` in `skills.map` and the baseline above, in the same commit.
