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

### 2. Spawn two finders

Spawn two subagents in one turn. Each gets the PR title and body, your pointer list, the ref names, `.scratch/bug-hunt/` as the folder for their notes, and the **Checklist** in full. Both hunt the whole diff, chunk by chunk, writing per-chunk candidate notes as they go. They differ only in trajectory: one starts at the changed chunks and pushes values forward through the code; the other starts at the consumers and the deploy story and traces backward into the diff.

Finders are recall-first: emit every candidate worth an argument, in the **Report** formats. Verifying is the refuter's job.

If the diff holds more than about 800 changed lines, spawn a third finder and divide the overflow chunks among them; a finder reading past its limit finds less.

Done when: every finder has returned candidates covering every chunk.

### 3. Merge

Pool your candidates and the finders'. Merge two candidates only when they name the same `where` and the same scenario; keep the fuller scenario. Two defects at the same symbol stay separate — an off-by-one and an unchecked return in one function are two findings. Merging is this stage's only job; verification waits for the refuter.

Done when: one list, no duplicates (same `where` and same scenario), every entry complete.

### 4. Refute

Spawn one fresh refuter that has seen no finder's reasoning. Hand it each candidate's where, scenario, and key fact, plus the ref names and `.scratch/bug-hunt/` as the folder for its tests and their output. Its standing instruction: refute each candidate; confirm only what survives. It re-derives from the code: traces the scenario's input from the entry point, follows every caller, reads the error paths itself, and treats any script or claim from earlier stages as untrusted.

Where the scenario is unit-testable and the clone's tests run without external services, it writes the failing test under `.scratch/bug-hunt/` and runs it, saving the output beside it as an artifact. A failing test is a lead: the scenario must still hold by reading the code.

Per candidate it returns one verdict with its reasoning in its reply:

- **refuted** — it can state positively that the claimed behaviour does not occur, or the code is already correct, quoting why.
- **confirmed** — the scenario holds; it returns the sharpened scenario and evidence, and a confidence per the rubric below.

Everything it cannot positively refute survives.

Done when: every candidate has a verdict.

### 5. Rank and report

Rank the survivors by severity, then by confidence within a severity, and write the report in the exact shape under **Report**. Emit every survivor up to the cap. Two findings is a fine number, and none is a valid outcome on a clean change.

Done when: the report parses and holds every survivor.

## Checklist

Every finder carries every item, over its chunks. The per-chunk forcing question underneath them all: *what input would make me write a fix commit against this line?*

- **Push inputs and states.** At, just below, just above every range boundary; empty, zero, one element; extreme sizes; invalid types and characters; repeated inputs; already-sorted, all-equal.
- **Walk the error paths.** Force each error branch to fire; every return value from an external call gets checked; what happens when the resource runs out.
- **Check concurrency by hand.** Two threads or processes sharing this state: is the access atomic, is the order forced? Scrutinize a change that touches locking or ordering as hard as one that adds it.
- **Check contracts and coexistence.** Every changed API, schema, serialized format, config, or log format, read by old and new code side by side; rows written before deploy read after it; an input BASE handled that HEAD now handles differently. Expand, migrate, contract.
- **Read the diff patterns.** Moved or renamed code: the real change hides inside the move — find it. Changed operators (`<` vs `<=`, `&&` vs `||`). Bounds of touched loops. State machines: unreachable or missing states. Caches: what does this change invalidate. Timezones, locales, string parsing.
- **Hunt omissions.** What the diff should contain and doesn't.
- **Scrutinize the tests.** Would each new or changed test fail if the code were broken? Thin tests mark where the author had no safety net; hunt there.

## Report

`.scratch/bug-hunt/findings.json` is the report; it carries every finding you have. At most 10 findings, each:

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

**Severity** drives rank:

- **1** — crash, data corruption or loss, a security hole, a broken deploy.
- **2** — a wrong result or broken contract on a path real users hit.
- **3** — a wrong result on an edge case.

**Confidence** records how the scenario was verified:

- **high** — an execution artifact shows the failure, or complete static tracing (which is full-strength evidence for contract, migration, and deploy-coexistence defects, where execution is structurally impossible).
- **medium** — the main path traced, some edges unchecked.
- **low** — plausible, not fully traced; still report it.