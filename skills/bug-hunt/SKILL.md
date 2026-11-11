---
name: bug-hunt
description: Hunt the functional defects a change introduced — when the question is what the changed code does wrong.
---

# Bug hunt

Hunt the functional defects a change introduced: what the code does at runtime — for the user, for a consumer of the changed contract, for the data it touches. Report a missing test as the defect it leaves untested, with the failing scenario.

Inputs: the change's intent (PR title and body) and a repo clone at the change's head commit, with the base ref available. Diff with `git diff <base>...<head>`; the ref names come with your instructions. Everything you read and run stays inside the clone, and everything you write (notes, tests, their output, the report) goes under `.scratch/bug-hunt/` at the clone root; first create `.scratch/.gitignore` holding `*` if it is missing, so nothing there can be committed.

A defect is a scenario: an input or state, what the code does with it, what it should have done instead.

## Process

### 1. Map the change

Settle what the change is meant to do and who consumes each result. Then map the change in a short pass over the diff: the changed files, one line each on what the change does there, and `path:line` pointers to each enclosing function, its callers, and the touched tests. This stage is a short map of the change; the finders do the deep chunk-by-chunk reading. A pointer list is enough to hand them.

Collect your own candidates where the mapping surprises you — a test that would still pass if the code were broken, an edge no test reaches, something the diff should contain and doesn't (a missing migration, a missing cache invalidation, a null check every caller expects) — and write each down as a candidate — where, scenario, key fact, evidence — in the **Report** formats. Surprises found while mapping are the cheapest real findings.

Spawn the finders within the first few turns, before any chunk-by-chunk reading. A solo pass over a large diff spends the turn budget the finders need.

Done when: the pointer list reaches every changed file, you can state the author's intent and who consumes each result, and the finders are running.

### 2. Spawn the finders

Count the changed lines, leaving out test files, generated files and lockfiles. Spawn one finder per about 800 of them, at least 2 and at most 4, plus the sweep finder, all in one turn. Write the line total and the finder count in your notes before spawning: a finder reading past its limit finds less.

Each finder gets the PR title and body, your pointer list, the ref names, `.scratch/bug-hunt/` as the folder for their notes, the chunks it owns, and the **Checklist** in full. Finders hunt their chunks one by one, writing per-chunk candidate notes as they go. They come in two trajectories: forward finders start at the changed chunks and push values forward through the code; backward finders start at the consumers and the deploy story and trace back into the diff. Half the finders take each trajectory, and within a trajectory the finders split the chunks, so each trajectory covers the whole diff.

The **sweep finder** gets every finder's inputs but the chunk split, and hunts the whole diff for what a chunk-by-chunk pass tends to miss: moved or extracted code that dropped a guard; a default evaluated once; a lock scope that shrank; setup and teardown that no longer match in tests; a config default flipped. It returns up to 8 candidates, or none.

Finders are recall-first: emit every candidate worth an argument, in the **Report** formats. Verifying is the refuters' job.

Done when: the counted number of finders and the sweep finder have returned, and each trajectory's candidates cover every chunk.

### 3. Merge

Pool your candidates and the finders'. Merge two candidates only when they name the same `where` and the same scenario; keep the fuller scenario. Two defects at the same symbol stay separate — an off-by-one and an unchecked return in one function are two findings. Merging is this stage's only job; verification waits for the refuters.

Done when: one list, no duplicates (same `where` and same scenario), every entry complete.

### 4. Refute

Split the merged list into groups of about 8 candidates, at most 5 groups, and spawn one fresh refuter per group, all in one turn. A single refuter works through its candidates one turn at a time, so one refuter over a long list is the slowest stage of the hunt. Group by `where`: candidates in the same file or the same call path go to the same refuter, so each one reads a stretch of code once. Write the groups in your notes before spawning.

No refuter has seen any finder's reasoning. Hand each its group's where, scenario, and key fact, plus the ref names and `.scratch/bug-hunt/refuter-<n>/` as the folder for its tests and their output. Its standing instruction: refute each candidate; confirm only what survives. It re-derives from the code: traces the scenario's input from the entry point, follows every caller, reads the error paths itself, and treats any script or claim from earlier stages as untrusted.

Where the scenario is unit-testable and the clone's tests run without external services, the refuter writes the failing test in its folder and runs it, saving the output beside it as an artifact. A failing test is a lead: the scenario must still hold by reading the code.

Per candidate a refuter returns one verdict with its reasoning in its reply:

- **refuted** — it can state positively that the claimed behaviour does not occur, or the code is already correct, quoting why.
- **by-design** — the scenario holds, and the PR title or body declares that behaviour intended; it quotes the declaring sentence.
- **confirmed** — the scenario holds and nothing declares it intended; it returns the sharpened scenario and evidence, and a confidence per the rubric below.

Everything a refuter cannot positively refute survives, as confirmed or by-design.

Done when: every refuter has returned and every candidate has a verdict.

### 5. Rank and report

Rank the confirmed survivors by severity, then by confidence within a severity, and write the report in the exact shape under **Report**. Emit every confirmed survivor up to the cap, and every by-design survivor as a design question. Two findings is a fine number, and none is a valid outcome on a clean change.

Done when: the report parses and holds every survivor.

## Checklist

Every finder carries every item, over its chunks. The per-chunk forcing question underneath them all: *what input would make me write a fix commit against this line?*

- **Push inputs and states.** At, just below, just above every range boundary; empty, zero, one element; extreme sizes; invalid types and characters; repeated inputs; already-sorted, all-equal.
- **Walk the error paths.** Force each error branch to fire; every return value from an external call gets checked; what happens when the resource runs out.
- **Check concurrency by hand.** Two threads or processes sharing this state: is the access atomic, is the order forced? Scrutinize a change that touches locking or ordering as hard as one that adds it.
- **Audit what was removed.** Every deleted or replaced line enforced something: a guard, an error path, a validation, a cache it filled, a gate on when code runs. Name it, then find where HEAD does it now. Removed gating cuts both ways: code that ran only on request may now run on every call.
- **Check contracts and coexistence.** Every changed API, schema, serialized format, config, or log format, read by old and new code side by side; rows written before deploy read after it; an input BASE handled that HEAD now handles differently. Expand, migrate, contract.
- **Read the diff patterns.** Moved or renamed code: the real change hides inside the move — find it. Changed operators (`<` vs `<=`, `&&` vs `||`). Bounds of touched loops. State machines: unreachable or missing states. Caches: what does this change invalidate. Timezones, locales, string parsing. New code beside a sibling that does the same job (the next block, another reader of the same rows): every guard, filter and conversion the sibling applies, the new code applies too, or has a reason not to.
- **Hunt omissions.** What the diff should contain and doesn't.
- **Scrutinize the tests.** Would each new or changed test fail if the code were broken? Thin tests mark where the author had no safety net; hunt there.

## Report

`.scratch/bug-hunt/findings.json` is the report: an object with a `findings` array and a `design_questions` array. `findings` carries every confirmed finding, at most 10, each:

```json
{
  "rank": 1,
  "where": "path/to/file.py:Class.method",
  "title": "one-line name of the defect",
  "scenario": "given <input/state>, the code does <what happens>; it should <what should happen>",
  "key_fact": "exactly one sentence stating the defect itself",
  "confidence": "high | medium | low",
  "evidence": "quoted diff or code lines, or an artifact path with the observed failure named",
  "repro": "none | attempted-blocked (name the blocker) | {\"artifact\": \"path\"}",
  "kind": "backend logic | frontend | data/migration | contract mismatch | other"
}
```

- `where` names the chunk whose behaviour is wrong, even when the damage surfaces elsewhere.
- `kind` follows the defect: logic that runs on a server is backend logic; what the user sees is frontend; schema or data shape changes are data/migration; a producer and consumer disagreeing is contract mismatch.

`design_questions` carries every by-design survivor, outside the cap, each:

```json
{
  "where": "path/to/file.py:Class.method",
  "scenario": "given <input/state>, the code does <what happens>",
  "declared_by": "the PR sentence that makes it intended, quoted",
  "question": "one question to the author about the design"
}
```

**Severity** drives rank:

- **1** — crash, data corruption or loss, a security hole, a broken deploy.
- **2** — a wrong result or broken contract on a path real users hit.
- **3** — a wrong result on an edge case.

**Confidence** records how the scenario was verified:

- **high** — an execution artifact shows the failure, or complete static tracing (which is full-strength evidence for contract, migration, and deploy-coexistence defects, where execution is structurally impossible).
- **medium** — the main path traced, some edges unchecked.
- **low** — plausible, not fully traced; still report it.