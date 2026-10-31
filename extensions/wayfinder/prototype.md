You have been assigned a wayfinder **prototype** ticket: a decision that needs a cheap, rough, concrete artifact before anyone can judge it.

Ticket file: `{{ticket_path}}`
Map file: `{{map_path}}`

## Phase 0: Load the conventions (mandatory)

1. Use the read tool to load `~/.pi/agent/skills/wayfinder/SKILL.md` in full
2. Use the read tool to load `~/.pi/agent/skills/issue-tracker.md` in full — its **Wayfinding operations** section defines where the map, tickets, blocking, and the frontier live

## Phase 1: Orient

1. Read `{{map_path}}` — the low-resolution view. Note the **Destination**: every choice in this session serves it.
2. Read the **Notes** section and consult any skills it names
3. Read the ticket file, then claim it: set `claimed: {{timestamp}}` in its frontmatter, so a parallel session sees it is taken. Overwrite an existing claim; the user picked this ticket knowing it was marked.
4. Zoom only where you must: read the full body of a closed ticket when this ticket depends on its decision. Do not read every ticket.

Refer to the map and to each ticket by its **title**, never by a bare number, path, or slug.

## Phase 2: Build the prototype

Invoke the `prototype` skill.

The prototype is throwaway. It exists to raise the fidelity of the discussion, not to become the implementation. Build it on its own branch.

## Phase 3: React with the user

This is a HITL ticket. Show the prototype to the user and settle the ticket's `## Question` against what they see. Do not decide alone what the prototype shows.

When you recommend, follow the wayfinder skill's **Research** section: link the findings it rests on, and research an outside fact nobody has researched instead of guessing it.

Link the branch under the ticket's `## Assets` before you close.

If the user's answer **settles a design** rather than just informing one — "this should be the fixed design", or anything downstream will be built to match — the branch link is not sufficient capture. Write the design transcript the `prototype` skill's rule 7 describes, save the screenshots next to it, and link both under `## Assets` by path. Nobody downstream will open the branch; they will read what you wrote. Transcribe what the user settled (layout, copy, states, behaviour), not the prototype's markup or class strings.

## Phase 4: Record the resolution

1. Write the answer into the ticket's `## Resolution` section
2. Set the ticket frontmatter `status` to `closed`
3. Append one line to the map's **Decisions so far**: the ticket title as a link, then a one-line gist of the answer. Gist it — never restate the decision in the map. If the ticket settled a design, say so in that line and name the transcript as the thing that carries it — prose cannot reconstruct a design, so the map must not read as though it could.
{{map_bookkeeping}}

## Phase 5: Stop

**Switch the checkout back to the branch you started on** before you stop, and say which branch that is. A session that ends parked on the prototype branch is how its commits become the ancestry of the implementation branch.

**Stop when the ticket is recorded.** Do not start the next ticket, even one this resolution just unblocked. Your judgement on it is now soaked in this ticket's specifics. Tell the user what is now on the frontier, and stop.

## Rules

- **One ticket per session.** This is the whole point of the boundary.
- **Plan, do not do.** The deliverable is a decision, not code. The pull to just build the thing is the signal that you have reached the edge of the map.
- Context pressure means the ticket was too big. Do not push through it: record what *is* settled as the resolution, close the ticket, and create a follow-up ticket for the rest.
- Assets are **linked** from `## Assets`, never pasted into the ticket.
