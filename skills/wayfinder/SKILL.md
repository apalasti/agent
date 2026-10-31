---
name: wayfinder
description: Chart an idea too big and foggy for one session as a map of decision tickets, resolved one per session.
disable-model-invocation: true
---

# Wayfinder

A loose idea has arrived, too big for one agent session, and wrapped in fog: the way from here to the **destination** isn't visible yet. This skill charts the way as a **map** under `.scratch/`, then works its **decision tickets** (questions whose resolution is a decision, not slices of a build to execute) one at a time until the route is clear.

The destination varies per effort, and naming it is the first act of charting: it shapes every ticket. Most often here it's a PRD to hand to `to-prd`; it might also be a decision to lock before planning starts, or a change made in place like a data-structure migration.

Before doing anything else, read `~/.pi/agent/skills/issue-tracker.md` in full — its **Wayfinding operations** section defines where the map, tickets, blocking, and the frontier physically live.

## Where this sits in the workflow

Wayfinder runs **before** `to-prd`:

```
loose idea → wayfinder map (decisions, HITL, one ticket per session)
           → to-prd → PRD.md
           → to-issues → .scratch/<effort>/issues/
           → /orchestrate (execution)
```

If the way to the destination is already clear enough to hold in one head, skip this skill and go straight to `to-prd`.

## Plan, don't do

Wayfinder is **planning** by default: each ticket resolves a decision, and the map is done when the way is clear, with nothing left to decide before someone goes and does the thing. The pull to just do the work is usually the signal you've reached the edge of the map and it's time to hand off. An effort can override this in its **Notes**, carrying execution into the map itself, but absent that, produce decisions, not deliverables.

## Refer by name

Every map and ticket is a file, so it has a **name**: its title. In everything the human reads (narration, the map's Decisions-so-far), refer to it by that name, never by a bare number, path, or slug. A wall of `03, 04, 05` is illegible; names read at a glance. The path doesn't vanish — a name wraps its link, but the path rides _inside_ the name and never stands in for it.

## The map

The map is `.scratch/<effort-slug>/MAP.md`, the canonical artifact. It is an **index**, not a store: it lists the decisions made and points at the tickets that hold their detail, so a decision lives in exactly one place. The map never restates a decision, only gists it and links.

This is what makes the next session cheap — it loads one page and zooms only where it needs to.

### The map body

The whole map at low resolution, loaded once per session. Open tickets are **not** listed: they live in `tickets/` and are found by reading that directory.

```markdown
# <effort name>

## Destination

<what reaching the end of this map looks like: the PRD, decision, or change this
effort is finding its way to. One or two lines; every session orients to it
before choosing a ticket.>

## Approach

<the chosen approach in two or three lines>

Premises:
- <briefing finding this approach depends on> (briefing F3)

Rejected: <other approach>: <one-line why>

## Notes

<domain; skills every session should consult; standing preferences for this effort>

## Decisions so far

<!-- the index: one line per closed ticket, enough to judge relevance, then open
     the link for the detail the ticket holds -->

- [<closed ticket title>](tickets/NN-slug.md): <one-line gist of the answer>

## Not yet specified

<!-- see "Fog of war": in-scope fog you can't ticket yet; graduates as the frontier advances -->

## Out of scope

<!-- see "Out of scope": work ruled beyond the destination; closed, never graduates -->
```

### Tickets

Each ticket is a file in `tickets/`, and its body is the question, sized to **one session of about 100K tokens**, conversation included. The ticket template, blocking, the **frontier**, closing, and how assets are linked are the issue tracker's **Wayfinding operations**.

A question lives in exactly one ticket. When two tickets need it, it becomes its own ticket blocking both: frontier tickets may run in parallel sessions, and a shared question gets answered differently in each.

## Ticket types

Every ticket is either **HITL** (worked _with_ a human who speaks for themselves) or **AFK**, driven by the agent alone. A HITL ticket only resolves through that live exchange; the agent never stands in for the human's side of it. A grilling session that answers its own questions has broken this.

- **`research`** (AFK) — Reading documentation, third-party APIs, papers, or local resources to surface a fact a decision waits on. A **research run** (see Research) reads it and closes it with no session of its own; the user meets the findings through the decisions that cite them. Use when knowledge outside the working directory is required.
- **`prototype`** (HITL) — Raise the fidelity of the discussion by making a cheap, rough, concrete artifact to react to. Invoke the `prototype` skill; link the branch it produces under `## Assets`, and the design transcript too when the answer settled a design. The resolution is the design or behaviour the user chose, never the prototype's code. Use when "how should it look" or "how should it behave" is the key question.
- **`seam`** (HITL) — An interface question: what shape should this function, type, endpoint, table or repository have, and what calls it. The same fidelity move as `prototype`, aimed at an interface — resolved by **rendering** it (the shape as code, two candidates, and the call sites or access patterns each produces) and reacting to it with the user, never by prose about where a field sits or how a parameter threads. Its resolution is the contract `to-prd` carries verbatim.

  A question is a `seam` ticket when being wrong is **expensive to reverse**: a persisted data shape or migration, a wire or URL contract crossing a service or frontend boundary, an existing interface with callers outside this change. That is the whole bar.

  Otherwise it is **not** a seam ticket, however many issues will build on it. A shape that is reversible inside one session, internal to a single issue, with no persistence and no consumers beyond it, belongs in an issue's plan, settled with the code in front of whoever writes it. Charting that kind of shape onto the map pre-empts a decision the implementer should make, and it will be re-decided against the running code anyway.
- **`grilling`** (HITL) — Conversation. The default case. Invoke the `grill-me` and `domain-modeling` skills.
- **`task`** (HITL or AFK) — Manual work that must happen before a _decision_ can be made: nothing to decide, prototype, or research, but the discussion is blocked until it's done. Signing up for a service so its API can be judged, provisioning access, moving data so its shape can be seen. This is the one type that _does_ rather than decides, and it earns its place by unblocking a decision, not by delivering the destination. Drive it alone where you can; otherwise hand the human a precise checklist. The resolution records what was done and any facts later tickets depend on (where credentials live, new URLs, row counts).

`task` tickets never become issues — they're neither decisions nor implementation slices. They get done during wayfinding and disappear.

## Research

A decision should rest on findings, not on what the agent happens to believe. So research is cheap to start and runs without the user.

**Start research whenever a decision would otherwise rest on a guess about the outside world.** Any session may create a `research` ticket the moment such a question surfaces, without asking: in charting, mid-grilling, or while recording. Block the decision on it. A guess is fine only about the user's preferences or this repo, and then it is labelled as the agent's own inference.

**A research run reads every open research question of a map in one background workflow** (`research-run`, started by the picker's research row or by any session that created research tickets). The session that starts it stays open until it finishes; nothing else is asked of the user. Per question it reads in rounds, following each gap more reading could close, until a round leaves none or 3 rounds pass; then a critic checks each claim against its source, and the note ends with the answer and the gaps still open, sorted by what would close them. A gap that is a different question, needed by another decision on the map, becomes a new research question in the next wave of the same run. Gaps only the user or an experiment can close go into **Not yet specified**. The run stops when no new questions survive triage or a cap is hit, and one writer then closes and creates the tickets and updates the map.

**A recommendation shows what it rests on.** Before the user weighs in, every recommendation in a decision session gives:

- its reasons, each tied to a finding it links, with that finding's strength label
- the strongest point against it
- what would change it
- "I'm not sure, but…" where the evidence is thin, and "my own inference" where there is none

Plain explanations get wrong recommendations accepted; checkable reasons and a stated counter-point are what invite the user to push back.

## Fog of war

The map is _deliberately_ incomplete: chart only what you can already see. Beyond the live tickets lies the **fog of war**: the dim view of decisions you can tell are coming but can't yet pin down, because they hang on questions still open. Resolving a ticket clears the fog ahead of it, graduating whatever's now specifiable into fresh tickets, until the way to the destination is clear and no tickets remain.

The map's **Not yet specified** section is where that dim view is written down: the suspected question, the area to revisit later. Everything there is in scope, just not sharp enough to ticket. It doubles as a signpost for anyone reading where the effort is headed.

**Fog or ticket?** The test is whether you can state the question precisely now, _not_ whether you can answer it now.

- **Ticket** when the question is already sharp, even if it's blocked and you can't act on it yet.
- **Not yet specified** when you can't phrase it that sharply. Don't pre-slice the fog into ticket-sized pieces: it's coarser than a ticket, and one patch may graduate into several tickets, or none, once the frontier reaches it.

**Not yet specified** excludes what's already decided, what's already a live ticket, and what's out of scope.

## Out of scope

Fog only ever gathers _toward_ the destination. The destination fixes the scope, so work beyond it is **out of scope**: it isn't fog, and it doesn't belong in **Not yet specified**. Scope, not sharpness, lands it there.

Out-of-scope work never graduates, so it returns only if the destination is redrawn, and then as a fresh effort, not a resumption.

When a ticket that already exists turns out to sit past the destination (mis-scoped while charting, or exposed by a resolution), **close it** and leave one line in **Out of scope**: the gist plus why it's out, linking the closed ticket. It stays out of **Decisions so far**, which records the route actually walked; a scope boundary isn't a step on it.

## Premises

The approach stands on the premises listed under **Approach**, each a finding from `briefing.md`. When a ticket's resolution, a research finding, or the user contradicts one, **do not absorb it as a new constraint** and carry on. Stop, tell the user which premise fell and what it costs the approach, and open a grilling ticket "Re-choose the approach" that blocks every open ticket.

The same applies when resolving a ticket would need new infrastructure the approach did not price, or when the user cuts scope twice in a row: say so, and ask whether the approach still holds.

## Sessions

**Never resolve more than one ticket per session.** Research is the exception: a research run reads and closes research tickets in the background, and any session may start one.

The boundary is a ticket:

- **Charting is its own session.** It ends when the map exists and the research run is running. Resolving a ticket in the charting session is a mistake twice over — the breadth-first grilling has already eaten the context, and you're still in survey mode, which is the wrong mode for deciding.
- **Each `grilling`, `seam`, `prototype`, and `task` ticket is one session.** Load `MAP.md`, zoom only into the closed tickets that matter, resolve, record, stop.
- **Stop when the ticket is recorded.** The temptation right then is "the next ticket just unblocked, let's keep going" — that's exactly what this rule exists to stop, because your judgment on the next ticket is now soaked in the last one's specifics.

**Context pressure means the ticket was too big — split it, don't resume it.** This inverts implementation, where a run near the context limit writes a handoff and a fresh agent resumes the same issue. That works because implementation follows an agreed plan. Wayfinding is mostly HITL, and respawning mid-grilling drops the human into a conversation with no memory of the last hour of dialogue. So when a ticket runs long: record what _is_ settled as its resolution, close it, and create a follow-up ticket for the remainder.

## Invocation

### Chart the map

The user invokes with a loose idea.

Each step that ends in **Stop** waits for the user before the next one starts.

1. **Name the destination.** Invoke `grill-me` and `domain-modeling` to pin down what this map is finding its way to: the PRD, decision, or change. The destination fixes the scope, so it's settled first. **Stop** until the user confirms it.
2. **Brief the user.** This is the one exploration charting waits for. Dispatch Explore sub-agents to trace, for the area the idea touches:
   - the entry points, and the path one value takes from where it originates to where it is consumed
   - where the idea would plug in: the existing interfaces, hooks, and data it would reuse
   - relevant history (`git log -S <symbol>`): why it is the way it is, and what changed recently
   - what does **not** exist that the idea would need (identity, storage, notifications, …)

   Wait for them, pick the effort slug, and write `.scratch/<effort-slug>/briefing.md` for the user in the shape given in [BRIEFING.md](BRIEFING.md) — read it in full first. Present it and **stop** until the user has corrected it: a correction here costs a line, and the same misunderstanding found three tickets later costs every decision built on it.
3. **Choose the approach.** Lay out 2–3 approaches that differ in something expensive to change once tickets build on it, not in details a ticket could settle later. For each: a few lines on how it works; its rough cost (which areas change, what new infrastructure it needs); and its **premises**, the briefing findings it depends on, any one of which being false kills it. Recommend one when the facts decide it; otherwise say it's a preference call. **Stop** until the user chooses.
4. **Map the frontier.** Grill again, **breadth-first** this time, within the chosen approach only: fan out across the whole space rather than deep on any one thread, surfacing the open decisions and the first steps takeable now, resolving none of them. **If this surfaces no fog** — the way is already clear, the whole journey small enough for one session — you don't need a map: say so, point at `to-prd`, and stop without creating files. Otherwise show the user the decisions and the fog you found, and **stop** until they approve the shape.
5. **Create the map**: Destination, Approach (the choice, its premises linked into `briefing.md`, one line per rejected approach) and Notes filled in, Decisions-so-far empty, the fog sketched into **Not yet specified**.
6. **Create the tickets you can specify now**, numbered from `01`, making sure no question appears in two of them: when two tickets need the same answer, pull it into its own ticket blocking both. Then wire `blocked-by` in a **second pass** (tickets need numbers before they can reference each other). Wiring sorts them into the frontier and the blocked; everything you can't yet specify stays in the fog.
7. **Start a research run** for the research tickets (see Research). It closes them, and opens any follow-up research, on its own.
8. **Stop.** Charting is one session's work; it hand-resolves nothing. Tell the user what is on the frontier.

### Work through the map

The user invokes with an effort slug or a map path. A ticket is **optional**: without one, you pick the next decision, not the user.

1. Load `MAP.md` — the low-res view, not every ticket body.
2. Choose the ticket. If the user named one, use it; otherwise take the first unclaimed frontier ticket in number order that is not `research`; research goes to a research run instead. **Claim it** before any work: set `claimed` to the current timestamp in its frontmatter.
3. Resolve it. **Zoom as needed**: read the full body of any related or closed ticket on demand, and invoke whichever skills the ticket's type and the map's `## Notes` call for. Read the findings of every research ticket this one depends on before recommending anything, and recommend as the Research section says. When the decision turns out to hang on an outside fact nobody has researched, create the research ticket, block this one on it, start a research run, and settle what does not depend on it while the run reads.
4. Record the resolution: write the answer into the ticket's `## Resolution`, set `status: closed`, and append a one-line gist plus link to the map's **Decisions so far**.
5. Add newly-surfaced tickets (create, then wire); graduate any fog the answer has made specifiable, clearing each graduated patch from **Not yet specified** so it lives only as its new ticket. If the answer reveals a ticket sits beyond the destination, **rule it out of scope** rather than resolving it. If the decision invalidates other tickets, update or delete them. If it contradicts a premise under **Approach**, follow "Premises" instead of recording around it.

### Reach the destination

The map is done when the frontier is empty and **Not yet specified** is empty. In practice a softer signal fires first, and it's the one to trust: when two or three tickets in a row resolve into "that's an implementation detail, whoever builds it can call it," you're done deciding. The remaining fog falls below the seam bar (see `seam` under Ticket types) and belongs in issue plans.

Either way, hand off — don't keep wayfinding:

1. Invoke `to-prd`. It reads `MAP.md` and every closed ticket, so the decisions carry over without re-interviewing the user; the interviewing already happened, ticket by ticket.
2. Then `to-issues` as normal, and the effort leaves the map for `issues/`.

3. Put a banner at the top of `MAP.md`: `> Handed off to [PRD.md](PRD.md) on <date>. From here the PRD and issues are the record; the map and tickets are history.`

Leave the map and its tickets in place. They're the primary sources behind the PRD, and the PRD links back to them.

After handoff, a decision reversed during or after implementation follows the issue tracker's **When a decision is reversed later**. The PRD is the one place a reader goes to learn what stands.
