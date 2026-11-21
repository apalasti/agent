# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `.scratch/`.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`
- Implementation issues are one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- Triage state is recorded as a `Status:` line near the top of each issue file (see `triage-labels.md` for the role strings)
- An implementation issue is closed by setting `Status: done`; it is unblocked when every ticket its `Blocked by` lists is `done`
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/` (creating the directory if needed).

## Decisions prose cannot carry

Specs and issues leave out file paths and code, which go stale. The exceptions are decisions prose cannot carry precisely:

- **A settled interface is carried as its shape, verbatim**: signature, type declaration, endpoint contract, table-and-column sketch. Where a `seam` ticket settled it, copy its `## Resolution`. A prose re-description is the version that gets reversed.
- **A prototype is a spec written in code, never a source of code.** It shows what to build; its code, markup and component structure are not reused, and nothing is copied out of it. What it settled is carried in words:
  - a settled **design** by its design transcript (`design/<slug>.md`, written by the `prototype` skill), linked by path and named as binding: what the user sees (placement, emphasis, copy, states), with the screenshots settling any disagreement;
  - a settled **behaviour** as the states, transitions and rules the walkthroughs proved, written into the decision it supports.

  Summarising either, or writing "per the prototype", loses exactly the details that get reinvented. A deliberate departure is written down as a departure; silence reads as an oversight and gets implemented as one.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `.scratch/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `.scratch/<effort>/wayfinder/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`seam`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `.scratch/<effort>/wayfinder/` for files that are open, unblocked, and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Ticket body**: `## Question`, `## Assets`, `## Resolution`. Assets are linked from `## Assets`, never pasted in: research notes as paths under `research/`, prototypes as the branch name the `prototype` skill produced, design transcripts and their screenshots as paths under `design/`.
- **Resolve**: write the answer into the ticket's `## Resolution`, set `Status: resolved`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`. A `research` ticket's gist goes to the map's `## Findings` instead of Decisions-so-far.
- **Seam resolution**: a `seam` ticket is the exception to "linked, not pasted": its resolution **is** the shape, so the signature, type declaration or table sketch is written into `## Resolution` as code, along with the rejected candidate and one line on why it lost.

## When a decision is reversed later

Decisions get reversed downstream: the code gets built, the call sites become real, and the shape turns out wrong. A resolved ticket is superseded, not rewritten. Leave its `## Resolution` text as it stands and:

1. Add one line at the top of that section: `> Superseded by <link to where the new decision lives>`
2. Record the new decision where it now stands. Before hand-off, that is a new ticket, and the map's Decisions-so-far gist points at it. After hand-off, it is the spec, with one line naming what it replaced.

Rewriting it destroys the record, and the reason the first answer was wrong is usually the most useful part.
