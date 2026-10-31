You have been asked to start a **research run** on the wayfinder map for **{{effort}}**: every open research question on its frontier is read in the background, the new questions the findings raise are followed, and the results land on the map without the user.

Map file: `{{map_path}}`
Effort directory: `{{effort_dir}}`

## Phase 0: Load the conventions (mandatory)

1. Use the read tool to load `~/.pi/agent/skills/wayfinder/SKILL.md` in full
2. Use the read tool to load `~/.pi/agent/skills/issue-tracker.md` in full — its **Wayfinding operations** section defines where the map, tickets, blocking, and the frontier live

## Phase 1: Collect the questions

1. Read `{{map_path}}` — the low-resolution view. Note the **Destination**.
2. Read every open, unblocked `research` ticket in `{{effort_dir}}/tickets/`.
3. A ticket whose `## Assets` already links a findings file was read by an earlier run that died before recording. Leave it out of the run; at the end, record it yourself the way the run's writer would (Phase 3).
4. Claim each remaining ticket: set `claimed: {{timestamp}}` in its frontmatter.

## Phase 2: Start the run

Call `SubagentWorkflow` with `name: "research-run"` and these args:

```json
{
  "effortDir": "{{effort_dir}}",
  "tickets": [{ "number": "<NN>", "slug": "<ticket slug without the NN- prefix>", "title": "<ticket title>", "question": "<the ticket's ## Question, verbatim>" }]
}
```

Tell the user the run has started, which questions it covers, and that this session must stay open until it finishes. Then wait for the completion notification.

## Phase 3: Report

When the run finishes, read its result and the map. Tell the user, by ticket title:

- which research tickets were closed and which were created, and the gist of each answer
- the fog it added to **Not yet specified**
- any question that failed, left open for the next run
- whether a cap stopped it with questions still unread (`capped: true`)
- any premise it reports contradicted: for each, follow the wayfinder skill's **Premises** section now

Then say what is on the frontier, and stop.
