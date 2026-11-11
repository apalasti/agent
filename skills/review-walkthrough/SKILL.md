---
name: review-walkthrough
description: Walk the user through a colleague's PR in chat, as a triage page of what to raise and then each feature's walkthrough as the change's story with path:line references and diff excerpts quoted from the real diff.
disable-model-invocation: true
---

Give the user, in chat, a PR they are about to review. They know the codebase but not this change. The editor posts a **triage page** first: every finding ranked across the PR by what stops the merge — the defects the bug hunt confirmed and the doubts reading the design raises. Each feature's **walkthrough** follows on request: how the change works step by step, with each finding in full at the step its evidence sits. Everything written stays out of what the repo tracks.

A walkthrough's prose carries the story and the doubts. The `path:line` references open the files in VS Code at the change, where the reader compares with main for the full hunk; the diff excerpts in the walkthrough show only what their step discusses.

## Process

Run this skill in the main session, from the PR's worktree checked out at the commit under review.

1. **Resolve the range.** BASE is the branch the PR targets, fetched (`origin/main`). HEAD is the worktree's commit. Read `gh pr view <n> --json title,body,baseRefName` for the title, the work item and the target branch, then `git diff --stat BASE...HEAD` and `git log --oneline BASE..HEAD`. Read code with `git show <sha>:<path>` and `git grep <pattern> <sha>`, at BASE (`git merge-base BASE HEAD`) or HEAD.
2. **Start the bug hunt.** With BASE and HEAD resolved, spawn one bug-hunt subagent in the background (`run_in_background: true`) and go on to step 3 at once: the writers draft while it runs, and its findings join their walkthroughs at step 10. The spawn prompt names only `~/fun/agent/skills/bug-hunt/SKILL.md`, to read and follow; the PR's worktree as its clone, with BASE the merge-base sha and HEAD the sha under review as the refs for `git diff`; and the PR number, title, body and work item, and the ask that its reply carries the findings, the design questions and the path of its report file. No doubts, no running example, no report sheet, no review comments. Skip the hunt when every changed path in the stat is docs, a lockfile or generated.
3. **Split and spawn.** Read [EDITOR.md](EDITOR.md) in full and follow it: the main session is the editor, and one writer per feature runs steps 4–10. This holds for every PR, one feature included.
4. **Read every hunk in scope yourself.** Sort them into the story (a condition, formula, data shape or flow the behaviour depends on), the structure (state, fetching or ownership moved between modules, providers or components, a hierarchy redrawn, units deleted or replaced, even when what the user sees stays the same) and the mechanical (renames, generated files, formatting, wiring that only passes a value through). A restructure is never mechanical, however much of it is moves.
5. **Run the lookups** (see **Lookups**).
6. **Pick the running example.** Take a fixture from the tests the PR adds or touches, else the PR description. Choose the one entity whose value changes at the most story steps, and keep 1–3 of its rows for the table. Read every value from the fixture.
7. **Trace the story.** One step per place where the example's value is decided or changes, from the entry point to the screen. At each step, read the code at BASE and at HEAD, and note the example's value. The story also carries what the change means for its surroundings: who reads each added or changed thing and each shim's removal condition, where a removed condition is enforced now, what a migration does by design and who creates and deletes its data, and what new work runs, how often, and what it competes with. Note each behaviour change a user will see, with its `path:line` and its evidence: a test that pins it, a commit message, or none. A restructure gets its own step even though the example's value does not change there: which unit owned what at BASE, which owns it at HEAD, who reads it from where, and what was deleted or merged on the way. More than about 8 steps means you are narrating hunks, not the story.
8. **Pass the lenses** over every non-mechanical hunk (see **Lenses**). A lens answer that is surprising or doubtful becomes a doubt at the story step that references the hunk.
9. **Draft** to the **Layout**, in the **Register**, using the **Diff excerpts** and **References** forms, then run **Check** and fix every miss. The draft is returned only once it passes. The draft lives in one temp file outside the repo, grown one part at a time (`cat >>`); a rewrite of the whole file re-pays everything already written.
10. **Fold in the hunt.** The editor resumes the writer with the hunt's findings and design questions on its files. Place each per the **Doubts** rules, edit the draft in place, run **Check** again and return the walkthrough. When the hunt did not finish, the draft stands and its provenance says so.

## Lookups

- **Consumers:** for each changed or removed function, field and column, run `git grep -n` at HEAD (BASE for removed names) yourself, and read each hit's line for what it does with the value. No agent.
- **Reuse:** for each new condition, helper or constant, spawn one Explore agent, all in one turn, with `max_turns` 15. Give it the repo path, HEAD and the one concept, phrased as what it decides, not its name: `MAINT` in an id is a maintenance check, so ask for every maintenance check. It returns at most 5 matches, each as `path:line` from the repo root, what it decides, and how it differs from the new code.

## Lenses

For every hunk that is not mechanical, three questions:

- **Belongs here?** Does the new code live with the data and the helpers it belongs with; any cross-module import or global access.
- **Already exists?** Does an existing helper, constant or condition do this.
- **Needs to exist?** What could the change cut, and where would it go instead.

A structure hunk also gets **holds together?**: does each new unit own one thing, do its readers get it from where it lives, and is the new split simpler than the one it replaced. The answer, held or not, is stated in the restructure's step.

A hunk that adds or repurposes a field or parameter also gets **field meaning**: its allowed values, what null means, whether its name still says what it holds.

An answer that is surprising or doubtful becomes a doubt at the story step that references the hunk's `path:line`. A hunk no step reaches carries its doubt to the **Other hunks** part before **Try it in the UI**. The lenses that held go in the coverage line.

The walkthrough answers what reading the design can answer: the story, placement, reuse, simplicity, field meaning, consumers, removed code, what a migration does by design, load. A question that only pushing a value through the code answers — untested input states, the flag off, write-path collisions, a row stored before deploy read by HEAD, an input BASE handled that HEAD now handles differently — is the bug hunt's: step 2 runs it, and its findings appear as defects. This walkthrough does not re-ask them.

## Doubts

A doubt sits right after the step that concerns it, led by `**Doubt N:**`, numbered in order of appearance, condensed: the concrete fact behind it (the existing helper with its `path:line`, the callers, the value that is lost) in a sentence, the evidence for and against (a docstring, what the fixture shows) in a sentence, then one question to the user. A taste doubt names its destination as a question: where the code would go, or what it would cut. Write it as a question to the reader, never as a draft PR comment. Missing test coverage is stated in the doubt it concerns. A doubt that later proves a non-issue is an accepted cost; a wrong fact is not.

What you could not check is not a doubt: it goes under **Not checked, look yourself**, saying where to look and what to find out.

**Defects.** A confirmed finding from the hunt sits where its doubt would, right after the story step that touches the code, as `**Defect N (severity <1-3>):**`, numbered in order of appearance among defects, independently of the doubts. It gives the scenario as a fact, how it was established — `observed` for a failing test or probe output, `traced` for complete static tracing — and one question to put to the author: a fix direction, or the input to ask about. It states a failure, so it never reads as a doubt, and it never leaves the reader with "wrong" and nothing to do.

A finding that plainly answers a doubt's question at the same step replaces that doubt; both lists renumber from 1. Where the answer is arguable, keep the doubt and add the defect after it: a duplicate costs a sentence, a lost question costs the review. A taste doubt is never answered by a hunt. A finding whose `where` no step reaches goes to **Other hunks** with its `path:line`. A finding at medium confidence is not a fact this walkthrough states: it becomes a doubt at its step, its question the finding's scenario, tagged *(hunt: medium confidence)*. A finding at low confidence goes under **Not checked, look yourself**, saying where to look and what to find out.

A design question from the hunt becomes a doubt at the step its `where` reaches, carrying its question; it is never a defect.

**Tiers.** Every defect and doubt gets one tier, which places it on the triage page, and a short kind. The first tier that fits wins:

- `fix`: a confirmed defect.
- `discuss`: a doubt whose answer changes behaviour, stored data or the API response; load that grows with the data, such as an unbounded read; a design question from the hunt; a medium-confidence finding.
- `cleanup`: every other doubt — placement, reuse, needs-to-exist, holds-together, field naming, dead code, a fixed-cost slowdown. Its kind groups it on the page: `performance`, `types`, `placement`, `dead code`, `CI`, or another short kind when none fits.

## References

A reference is `path:line`, the new-side line at HEAD. Relative to pi's working directory when the file is under it; `~/…` absolute otherwise. Every reference carries its full path, every time: a bare file name (`model.py:1778`) or a bare `:line` opens nothing, however clear the location is from the sentence before. `/Users/…` opens nothing, and markdown links do worse: write neither. In the story prose, a reference sits in parentheses right after the name or line it documents. Following a reference opens the file in VS Code at the change; GitLens **Open Changes with Branch or Tag…** against main keeps the line.

## Diff excerpts

A story step is: title, prose, reference, diff excerpt, closing prose.

The excerpt is fenced ` ```diff `, placed after the sentence it illustrates and preceded by its `path:line` reference. That sentence is the excerpt's anchor: it names what the excerpt shows and ends with a colon leading into the block. Rules:

- **Quoted, never re-typed.** Excerpt verbatim from `git diff BASE...HEAD -- <path>`. The only licence is re-flowing line breaks to keep the block small.
- **Trimmed to the step.** Only the `-`/`+` lines the step discusses. A context line only when the changed lines alone cannot say where they sit. The `@@` header is dropped.
- **Prose and excerpt split the work.** The prose before the excerpt states the mechanism and what changed; the closing prose says what the change means for the running example, with the example's key value **bold**. Neither repeats the other.
- **Anchored to one claim.** The reader must never guess which claim a box backs: when no sentence names what the excerpt shows, cut the excerpt.
- **Words are the fallback.** A step with no quotable diff — a new function, a restructure spanning hunks — is prose plus reference, with no excerpt.

## Register

Write in the wait-what register: a fact lands first, and the context that keeps the reader from asking "wait, what?" follows in the same breath. Concretely:

- **Give context.** Every fact carries what makes it meaningful — the condition it depends on, who reads the result, what it changes for the running example. The prose is written so the reader can follow the step without opening the reference; opening the file is for checking and diffing, not for understanding.
- **Simplified Technical English.** Short sentences, one idea each, the plain word over the clever one, no idioms.
- **The project's own domain terms.** Use the names the codebase itself uses for its concepts; where the repo has a GLOSSARY.md, its terms are the vocabulary.
- **Make the important scannable.** Step titles say the change, the example's key values are bold, doubts stand apart from story prose. A story that reads as one uniform flow hides exactly what the reader must react to.

## Running anything

Tests are never run, and the app is never started: CI runs the tests, and **Try it in the UI** says how the user can see the change. A probe, a throwaway script against the worktree, may only confirm a doubt already raised. Confirmed: the doubt gives the input and the observed output in a line or two, without the script. Refuted: drop the doubt. Needs the database, Docker or another service: skip the probe and mark the doubt "not confirmed". The bug hunt is the exception: it runs its own reproduction, and a defect's basis is the output the hunt observed, in a line or two.

## Check

The run verifies its own factual claims as far as greppable; the user grades usefulness, not truth. Fix every miss:

- Every backticked name greps at HEAD, or at BASE when it was removed (`git grep -nF -- '<name>' <sha>`). Collect the names from the draft with fenced blocks stripped (the `awk` of the word count), each name within one line: a fence's backticks pair with the prose's into multi-line "names", and an empty line in a `-F` pattern matches every line and runs for hours on a large JSON fixture.
- Every `path:line` resolves to the line it describes (`git show <sha>:<path> | sed -n '<line>p'`), and its path opens from pi's working directory as written (`test -f <path>`).
- Every example value is read from the fixture, not inferred.
- Every structure hunk is reached by a step that names the old and new owner.
- Every defect's `where` greps at HEAD and its `path:line` is the line the finding names.
- Every doubt's factual claims are checked the same way.
- Every doubt and defect has its `finding:` line on the report sheet, with the `path:line` of its hunk's new-side line, and every `finding:` line has its doubt or defect in the walkthrough.
- Prose words fit the band: at most about 300 for a story of one or two steps, 600–1,100 otherwise, plus at most 50 per folded defect (the hunt caps its findings at 10), counting prose outside fenced code blocks from a temp file outside the repo: `awk '/^```/{f=!f;next} !f' <draft> | wc -w`. Over the band, cut and count again: the draft is returned only inside it.

## Layout

Top to bottom:

1. `## PR #<n>: <PR title>`
2. **Provenance:** one line naming the commit it was written against, the base it was diffed against and the work item, and the hunt: the subagent that ran against the same range and how many findings it returned, or that it did not finish.
3. **What changes:** one paragraph saying what happened before and what happens now, as the user would notice it.
4. **Running example:** one sentence naming the fixture and its key value (the day, the user, the tenant), then a table of its 1–3 rows with the columns the story uses.
5. **Story steps:** `**N. <short title>.**` and the step form of **Diff excerpts**. Steps refer to each other by number ("Section 6 depends on that"). A step the example does not reach says so.
6. **Doubts and defects** inline, after their step.
7. **Other hunks:** when a hunk no step reaches carries a doubt, or a finding no step reaches, one short part here.
8. **Try it in the UI:** one lead-in line naming the screen and the run or record to open, then bullets with what to see and what should differ from before. The starting state is reachable, or made so: when the reader must first create data to see the change, the lead-in gives the one write that creates it — the import, the curl, the seed — never a presupposition. When nothing reaches a screen, one line saying the change cannot be tested through the UI.
9. **Coverage:** one line, `Checked, nothing found: …`, naming the lenses that held, with a short reason where useful.
10. **Not checked, look yourself:** one bullet per thing not checked, saying where to look and what to find out. Omitted when there is none.

Code names go in backticks. Paths in references follow **References**, in full every time. Every name greps in the code or the repo's docs, or is defined at first use.