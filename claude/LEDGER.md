# Ledger

What `claude/skills/` takes from Matt Pocock's skills, and every line where it differs.

**Baseline:** `mattpocock-skills/skills` @ `5863806` (the `# baseline` line in `skills.map`). Matt's paths below are relative to `mattpocock-skills/skills/skills/`.

**Rule:** Matt's text is the default. A difference stands only if it is listed here with its reason. Edits never reflow Matt's lines, so `./diff.sh [name]` shows exactly the hunks below and nothing else.

Edit IDs come from the 2026-11-21 review of the pi forks in `skills/` against Matt's. Edits were copied word for word from those forks unless marked *adjusted*.

## Identical to Matt's

| Ours | Matt's |
|---|---|
| `codebase-design/` | `engineering/codebase-design/` |
| `diagnosing-bugs/` | `engineering/diagnosing-bugs/` |
| `domain-modeling/` | `engineering/domain-modeling/` |
| `grill-me/` | `productivity/grill-me/` (user-only alias that calls `grilling`) |
| `wait-what/` | `productivity/wait-what/` |
| `writing-for-agents/` | `productivity/writing-for-agents/` |

`diagnosing-bugs` keeps Matt's agent-run HITL script (rung 10). Claude Code's Bash tool may not give the script's `read` a stdin. If it fails in practice, re-adopt pi's D1 (the user runs the script and pastes back the `--- Captured ---` block).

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

## pi divergences not carried over (Matt's text kept)

Kept in pi's `skills/`; left out here to test whether they're needed.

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

## Matt's skills not adopted

- **Issue-tracker flow:** `to-spec`, `to-tickets`, `wayfinder`, `implement`, `implement-spec`, `triage`, `setup-matt-pocock-skills`. These need a configured tracker; pi uses its own local-markdown tracker and `/orchestrate`, which aren't ported.
- **`code-review`:** collides with Claude Code's built-in `/code-review`, and also needs the tracker. `tdd`'s "see the `code-review` skill" therefore resolves to the built-in.
- **`improve-codebase-architecture`, `grill-with-docs`:** not adopted in pi either; still open there.
- **`handoff`, `teach`, `to-questionnaire`, `retro`, `wizard`, `ask-matt`:** not used.
- `in-progress/*` and `misc/*`: not used.

## Skills from this repo (not Matt's)

Their upstream is a path in this repo (`../` in `skills.map`), so `./diff.sh` compares against that copy.

### `show-me/` ← `../skills/show-me/` (HumanLayer's, MIT, as vendored for pi)
- **SM1, new `scripts/render.sh` + one guidance paragraph in `SKILL.md`:**
  - When an answer uses Mermaid, the whole answer is written as one markdown document and piped to `render.sh <slug>`. The terminal reply is the page's path plus one sentence.
  - The script writes `$TMPDIR/show-me/<slug>.html` and opens it in the browser. The page renders the prose with marked, the code with highlight.js, and the Mermaid diagrams with mermaid (pinned CDN versions). It follows the OS dark/light setting, a click toggles a diagram between fit and actual size, and a diagram that fails to parse shows its error.
  - The answer is kept as `<slug>.md` next to the page. To revise it, the agent Edits only the changed parts of the `.md` and runs `render.sh <that .md>`, which rebuilds the page without opening a new tab; the user refreshes. This is for iterating on a plan or proposed changes without rewriting the answer each round.
  - Answers without Mermaid stay in the terminal.

  Why: Claude Code's terminal prints Mermaid as source, and splitting prose (terminal) from diagrams (page) makes them hard to read together. Claude-only: pi's `skills/show-me` is unchanged.

## Re-syncing with upstream

1. `git -C mattpocock-skills/skills pull --ff-only`. `./diff.sh` then warns that the clone is past the baseline.
2. For each skill, compare Matt's changes since the baseline (`git -C mattpocock-skills/skills log -p <baseline>..HEAD -- skills/<path>`) with the hunks this ledger lists.
3. Re-copy Matt's dir, re-apply the listed edits, and run `./diff.sh`: only the listed hunks may remain.
4. Bump `# baseline` in `skills.map` and the baseline above, in the same commit.
