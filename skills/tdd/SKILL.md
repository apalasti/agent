---
name: tdd
description: Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
---

# Test-Driven Development

TDD is the red → green loop. This skill is the reference that makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Every section applies on every cycle: consult them before and during the loop, not after.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test is integration-style and reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for mocking guidelines.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** Before writing any test, write down the seams under test and confirm them with the user. No test is written at an unconfirmed seam. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

Ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

When the shape of that interface is itself in question (how deep the module is, where the seam belongs, what the interface should expose), call the Skill tool with "codebase-design" for the vocabulary. It is the shared source of the module, interface, depth, seam, adapter, leverage and locality terms, and it is a reference to consult, not a session to run.

## Every test must be able to fail

**A test must carry an assertion able to contradict the code.** Name the change to production code that would make it fail. If you cannot name one, the test has no value — delete it rather than keeping it for the coverage.

Genres that go through public interfaces and survive any refactor, yet fail this bar:

- **Fixture echoes** — asserting a value lands somewhere unchanged. It cannot fail while the code is self-consistent.
- **Round trips through a matched pair** — mint then parse, serialise then deserialise. Catches only self-inconsistency. Assert against a hand-written literal instead.
- **Subsumed tests** — every assertion already made by another test. It reddens only when that one does.
- **Framework guarantees** dressed as product behaviour — that the dropdown closes on outside click is the library's test, not yours.
- **Assertions that match nothing** — a regex no component renders, a negative assertion about something the fixture never contained. Vacuously green forever.

Two habits that keep this honest:

- **Build the fixture hostile to the assertion.** A test claiming an ordering builds its input in the wrong order; one claiming something is filtered out puts it in. A pre-sorted fixture leaves the production sort unpinned, and a comparison blind to ordering (a dict `==`, an unordered contains) pins nothing at all.
- **Check subsumption before adding a tier.** A page-level test that re-proves what the component test already proved buys nothing and costs a second thing to maintain. Test each decision at the tier that owns it.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behavior hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behavior: you test the _shape_ of things rather than user-facing behavior, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet** taken from the behaviour the plan or spec asks for, not shaped by the code the last cycle wrote.

## Rules of the loop

- **Red before green.** Write the failing test first, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Refactoring is not part of the loop.** It belongs to the review stage (see the `code-review` skill), not the red → green implementation cycle.
