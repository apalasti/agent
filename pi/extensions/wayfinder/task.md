You have been assigned a wayfinder **task** ticket: manual work that must happen before a decision can be made.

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

## Phase 2: Do the work

There is nothing to decide here. Something must be done — an account created, access provisioned, data moved — before a later ticket can be discussed at all.

Drive it alone where you can. Where you cannot, hand the user a precise checklist and wait for them to work through it.

The task earns its place by **unblocking a decision**, not by delivering the destination. If you find yourself building the thing the map is heading toward, stop: you have reached the edge of the map.

## Phase 3: Record the resolution

1. Write into the ticket's `## Resolution` what was done, plus any fact a later ticket will depend on: where credentials live, new URLs, row counts, names of things that now exist
2. Set the ticket frontmatter `status` to `closed`
3. Append one line to the map's **Decisions so far**: the ticket title as a link, then a one-line gist of the answer. Gist it — never restate the decision in the map.
{{map_bookkeeping}}

## Phase 4: Stop

**Stop when the ticket is recorded.** Do not start the next ticket, even one this resolution just unblocked. Your judgement on it is now soaked in this ticket's specifics. Tell the user what is now on the frontier, and stop.
