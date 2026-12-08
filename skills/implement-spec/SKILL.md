---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code."
disable-model-invocation: true
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

Read `~/.claude/skills/issue-tracker.md` in full first: the issue tracker is local markdown in `.scratch/`.

The goal is the entire spec implemented on the **current branch**, one commit per ticket, with every ticket resolved the way the issue tracker closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Start every subagent with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

Run tickets **one at a time**: they touch the same files, and each is committed alone. Never run two **implementer subagents** in parallel.

## Steps

1. Read the spec and tickets to understand the task graph.

2. (optional) Use an **exploration subagent** to conduct any exploration required by the tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the repo, accessible by all future subagents. This lets **implementer subagents** focus on implementation rather than exploration.

3. Record the starting commit (`git rev-parse HEAD`) and every path `git status --porcelain` lists. That uncommitted work is the user's: never stage it, commit it, or revert it.

4. For the next **frontier** ticket, a fresh **planner subagent** explores the code and writes the ticket's plan under `## Plan` in the ticket. Then a fresh **implementer subagent**, in this checkout, calls the Skill tool with `tdd` to build the ticket from that plan.

5. Once the **implementer subagent** completes, run `git status --porcelain`, subtract the paths recorded in step 3, and commit what remains with an explicit `git add -- <paths>`, never `git add -A` or `git add .`. Then resolve the ticket the way the issue tracker closes work.

6. Take the next **frontier** ticket and repeat from step 4 until every ticket is resolved, reviewing each **chunk** as it ends (step 7).

7. A **chunk** ends at the last ticket, or when the next ticket works in a different area of the system than the chunk. Call the Skill tool with `review-since`, with the chunk's start commit as the fixed point and the chunk's tickets as the spec. Call the Skill tool with `codebase-design` and check the chunk's changes for shallow modules and misplaced seams. Fix all findings in a single fresh **implementer subagent**, and commit its paths as in step 5.

8. Report the commits and the undo, `git reset --soft <start>`, which rewinds the commits and leaves every file as it is.
