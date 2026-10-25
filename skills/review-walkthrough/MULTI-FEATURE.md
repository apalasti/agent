# The editor

The main session is the **editor**: it splits the PR and spawns one **writer** per feature. With one feature, it posts that writer's walkthrough as its one reply. With two or more, it matches the writers' reports and posts an **index** that ends its turn; the user asks "walk <k>" or "all", and the editor posts the writers' walkthroughs verbatim. The editor reads the stat, the PR body, the log and the writers' reports — never code; the writers read the code. Two or more features are the one exception to the walkthrough's one-reply rule: the index is one reply, each feature's walkthrough another.

## Split

A **feature** is a behaviour change with its own entry point, named by the PR body or the log. Count the entry points: one entry point is one feature. At most 5 features; past that, merge the closest. The **mechanical remainder** is no feature: generated files, lockfiles, whole deleted files with their tests, docs-only changes, wiring that only passes a value through.

**Size floor.** A feature over 2,000 changed lines in the stat, counting neither test files nor the mechanical remainder, never goes to one writer. Split it along the layers or top-level directories the stat shows (the data model, the service, the UI) until each share is under the floor; each share is a feature, named for what it holds. The 5-feature cap wins over the floor.

Split by hunk, not by file. A file two features touch goes to both writers, each told which of its hunks are theirs ("only the hunks that set the override states").

## Writers

Spawn one general-purpose agent per feature, all in one turn, in the foreground (`run_in_background: false`); the session waits on them. A writer that dies kills the run, which starts over with no partial results.

Each writer reads SKILL.md and runs its Process unchanged — steps 4 to 10 and every rule — on its feature's hunks only. The spawn prompt carries:

- the worktree path; the PR number, title, body and work item; BASE and HEAD as exact commits, with BASE the merge-base (origin/main may have moved past it);
- its feature number and name in one line; its files, shared files qualified by which hunks are its; the other features' names, so it leaves their hunks alone;
- with two or more features, the two differences from the Layout: the post's header is `## PR #<n>, feature <k>: <feature name>`, and its doubts and defects are numbered `Doubt <k>.<n>` and `Defect <k>.<n>`;
- the report sheet's field list, and the return order: the post, then the report sheet;
- that it stops after step 9 and is resumed for step 10.

## Fold

Once every writer has returned, wait for the hunt (`get_subagent_result` with `wait: true`), reading its report file when the reply cuts the findings short. Then resume every writer in one turn (`resume` with its agent id, `run_in_background: false`), each with the hunt's findings whose `where` path is among its files, in the hunt's own words with severity, confidence and repro, and its design questions on those paths, and nothing about the other features' paths. A finding on a path no writer owns stays with the editor. Each resumed writer returns its post and report sheet again; those are the ones the editor uses. When the hunt did not finish, resume each writer with that fact alone.

## The report sheet

A fenced block, one line per item:

```text
feature: <k>. <name>
changed: <symbol> (<path:line>): <what changed>
writes:  <field, column or cache key>, by <symbol>
reads:   <field, column or cache key>, by <symbol>
adds:    <helper or condition> (<path:line>): <what it decides>
touches: <API response, stored data, cache schema, or none>
doubts:  <n>
defects: <n folded>
```

`changed`, `writes`, `reads` and `adds` repeat, one line per item. The `writes` and `reads` lines name the seam the hunt's contract and coexistence findings live on; the main session runs one hunt over the whole diff alongside the writers, and passes each writer the findings its files own at **Fold**.

## The editor's job

With one feature, post the writer's post verbatim as the one reply, appending a `### Defects` part only for a finding on a path no writer owned, then stop. With two or more:

1. **Cross-feature doubts.** Match each feature's `writes` and `changed` against every other's `reads`, and each `adds` against the others' `adds`. A match where one feature changes what another reads, or two helpers decide the same thing, is a doubt `Doubt X<n>`, written to SKILL.md's **Doubts** rules from the report lines it rests on. Verify its names and lines the way **Check** does (`git grep -nF`, one line from `git show`), reading nothing else. Resolve each unowned finding's `where` to a `path:line` with `git grep -nF`, the way a cross-feature doubt is verified.
2. **Rank the features by risk:** touches the API response, stored data or the cache schema first; then more defects, then more doubts; then more story steps.
3. **Write and post the index**, ending the turn on it:
   1. `## PR #<n>: <PR title>`
   2. **Provenance** as in the Layout, plus the ask line: `<N> features; ask for one by number ("walk 2") or "all".`
   3. **What changes:** one paragraph over the whole PR, as in the Layout.
   4. One line per feature, in risk order: `**<k>. <name>.** <one line> · <d> doubts · <f> defects · touches <…>`
   5. The unowned findings, each in full under `### Defects`.
   6. The cross-feature doubts, each in full.
   7. `### Defects`: one bullet per defect of every feature, from its writer's recap, then the unowned ones.
   8. `### Doubts`: one bullet per doubt of every feature, from its writer's recap, then the cross-feature ones.
   9. `Not walked, mechanical: …`, naming the remainder's files or groups.

## Feature posts

"walk <k>" posts that writer's post verbatim. "all" posts one reply with every feature's post in risk order, verbatim. The editor holds the writers' posts between turns.