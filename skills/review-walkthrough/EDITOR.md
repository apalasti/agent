# The editor

The main session is the **editor**: it splits the PR and spawns one **writer** per feature. Once the writers return, it writes their walkthroughs to one file and posts the **triage page**, which ends its turn. The user then asks "walk <k>" or "all", and the editor posts the walkthroughs verbatim. The editor reads the stat, the PR body, the log and the writers' report sheets — never code; the writers read the code.

## Split

A **feature** is a behaviour change with its own entry point, named by the PR body or the log. Count the entry points: one entry point is one feature. At most 5 features; past that, merge the closest. The **mechanical remainder** is no feature: generated files, lockfiles, whole deleted files with their tests, docs-only changes, wiring that only passes a value through.

**Size floor.** A feature over 2,000 changed lines in the stat, counting neither test files nor the mechanical remainder, never goes to one writer. Split it along the layers or top-level directories the stat shows (the data model, the service, the UI) until each share is under the floor; each share is a feature, named for what it holds. The 5-feature cap wins over the floor.

Split by hunk, not by file. A file two features touch goes to both writers, each told which of its hunks are theirs ("only the hunks that set the override states").

## Writers

Spawn one general-purpose agent per feature, all in one turn, in the foreground (`run_in_background: false`); the session waits on them. A writer that dies kills the run, which starts over with no partial results.

Each writer reads SKILL.md and runs its Process unchanged — steps 4 to 10 and every rule — on its feature's hunks only. The spawn prompt carries:

- the worktree path; the PR number, title, body and work item; BASE and HEAD as exact commits, with BASE the merge-base (origin/main may have moved past it);
- its feature number and name in one line; its files, shared files qualified by which hunks are its; the other features' names, so it leaves their hunks alone;
- with two or more features, the two differences from the Layout: the walkthrough's header is `## PR #<n>, feature <k>: <feature name>`, and its doubts and defects are numbered `Doubt <k>.<n>` and `Defect <k>.<n>`;
- the **report sheet** section verbatim, its block and the paragraph after it, and the return order: the walkthrough, then the report sheet;
- that it stops after step 9 and is resumed for step 10.

## Fold

Once every writer has returned, wait for the hunt (`get_subagent_result` with `wait: true`), reading its report file when the reply cuts the findings short. Then resume every writer in one turn (`resume` with its agent id, `run_in_background: false`), each with the hunt's findings whose `where` path is among its files, in the hunt's own words with severity, confidence and repro, and its design questions on those paths, and nothing about the other features' paths. A finding on a shared file goes only to the writer whose hunks contain its line. A finding on a path no writer owns stays with the editor. Each resumed writer returns its walkthrough and report sheet again; those are the ones the editor uses. When the hunt did not finish, resume each writer with that fact alone.

## The report sheet

A fenced block, one line per item:

```text
feature: <k>. <name>
start:   <path>: the one file to open first for this feature
moves:   <old unit(s)> → <new unit> (<path:line>)
changed: <symbol> (<path:line>): <what changed>
writes:  <field, column or cache key>, by <symbol>
reads:   <field, column or cache key>, by <symbol>
adds:    <helper or condition> (<path:line>): <what it decides>
touches: <API response, stored data, cache schema, or none>
finding: <Doubt|Defect id> | <tier> | <kind> | <path:line>[, <path:line>] | <title, at most 8 words> | <the scenario or the fact, one or two sentences> | ask: <question>
visible: <behaviour change a user sees> | <path:line> | <evidence, or none>
```

`moves`, `changed`, `writes`, `reads`, `adds`, `finding` and `visible` repeat, one line per item. `moves` names each unit the feature merges, moves or replaces. A `finding` line for a medium-confidence finding ends `| confidence: medium`; a defect's line ends `| severity: <1-3>`. The triage page is written from these lines alone, so each `finding` line states its scenario in full. The `writes` and `reads` lines name the seam the hunt's contract and coexistence findings live on.

## The editor's job

1. **Cross-feature doubts.** With two or more features, match each feature's `writes` and `changed` against every other's `reads`, and each `adds` against the others' `adds`. A match where one feature changes what another reads, or two helpers decide the same thing, is a doubt `Doubt X<n>`, written to SKILL.md's **Doubts** rules from the report lines it rests on and tiered by its **Tiers**. Verify its names and lines the way **Check** does (`git grep -nF`, one line from `git show`), reading nothing else. Resolve each unowned finding's `where` to a `path:line` the same way, number it `Defect X<n>` (`fix`) at high confidence or `Doubt X<n>` (`discuss`) at medium, and give it a kind.
2. **Rank the features by risk:** touches the API response, stored data or the cache schema first; then more defects, then more doubts.
3. **Rank the findings.** Every `finding` line, every cross-feature doubt and every unowned finding goes to its tier. Within `fix` and within `discuss`, the order is what stops the merge: by severity, severity 1 first, a finding without one after severity 3; within that, by its feature's risk rank. `cleanup` is grouped by kind.
4. **Sort the `visible` lines** against the PR body: a change the body does not mention is **unannounced**; one it mentions is announced.
5. **Write the walkthrough file**, unless the PR is small (**Small PR**), at `.scratch/review-walkthrough/pr-<n>-<head7>.md` in the PR's worktree, first creating `.scratch/.gitignore` holding `*` when it is missing. It holds `# PR #<n> · <PR title>`, then every walkthrough verbatim, in risk order, then `## Across features`: each cross-feature doubt and each unowned finding in full, to SKILL.md's **Doubts** rules.
6. **Write the triage page** to **The triage page**, run its **Check**, fix every miss, and post it, ending the turn.

The job is done when every `finding` line of every sheet, every cross-feature doubt and every unowned finding stands exactly once on the triage page, every `visible` line stands once as a 🔵 bullet or in the ✅ line, and every count in its verdict matches its section.

## The triage page

Top to bottom:

1. `# PR #<n> · <PR title>`
2. **Provenance**, one line: HEAD vs BASE as short shas, the work item, the stat's file count and `+added −removed`, and the hunt: how many findings it kept, or that it did not finish.
3. **Verdict**, a blockquote: `**Verdict: <one-clause judgement of the change>.**`, then one line of counts — `**<n> to fix** before merge · **<n> to discuss** · **<n> unannounced behaviour changes** · <n> cleanups, optional`. A count of zero drops its part.
4. `## The change in 30 seconds`: a `**Before:**` line and an `**After:**` line, as the user would notice the change; then at most 4 bullets from the `moves` lines, old → new; then at most one line for anything else that changed.
5. `---`, then `## 🔴 Fix before merge`: the `fix` findings, numbered from 1.
6. `## 🟡 Discuss with the author`: the `discuss` findings, numbering on from 🔴.
7. `## 🔵 Behaviour changes the PR body does not mention`: one bullet per unannounced change — the change, its evidence or *(Unverified.)* when it has none, `↳ <path:line>`. Then one line, `✅ Announced and fine: …`, naming the announced ones.
8. `## ⚪ Cleanups (<n>), optional`: the line `*Batch these into one comment, or skip them.*`, then one bullet per kind, `**<Kind>:**`, with one sub-bullet per finding — its claim, `↳ <path:line>`.
9. `---`, then `**Read in this order:**` the `start` files joined by `→`, a feature that `writes` what another `reads` before it.
10. The walkthroughs line: the walkthrough file's path, then `Ask "walk <k>" for one feature in chat, or "all".`, naming each feature by number and name.
11. `Not walked, mechanical: …`, naming the remainder's files or groups.

An empty section drops out.

**Finding form**, for 🔴 and 🟡, each a paragraph of its own:

```text
**<n>. <title>.** *(hunt: medium confidence)*
<the scenario or the fact>
↳ <path:line>[, <path:line>] · <Doubt or Defect id>
*Ask:* <question>
```

Each part is copied from the finding's line; the tag appears only on a medium-confidence finding. The walkthrough carries the evidence.

**Rendering.** pi's terminal markdown sets the form:

- Sections are `##`: a `###` heading prints its hashes.
- The page is plain markdown: raw HTML such as `<details>` prints as literal text.
- A `path:line` follows its claim after `↳`, outside any table: a table cell breaks words over 30 columns, and a broken path no longer opens.

**Small PR.** With one feature whose walkthrough is at most about 300 prose words, its walkthrough follows the triage page in the same reply, and no file is written.

**Check.** Fix every miss:

- Every `path:line` and id on the page is copied verbatim from a report line or a verified cross-feature doubt.
- Every count in the verdict matches its section.
- The walkthrough file exists at the path the page names, unless the PR is small.
- Prose is at most about 900 words, counted as in SKILL.md's **Check**. Over it, shorten the claims and the change in 30 seconds; every finding stays.

## Walkthroughs

"walk <k>" posts that feature's walkthrough verbatim. "all" posts one reply with every walkthrough in risk order, verbatim. The walkthrough file holds them between turns.
