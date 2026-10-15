# bb-plugin-pi-subagents

See what pi subagents and workflows (`@tintinweb/pi-subagents`) in a bb thread are doing, and act on them. For
threads on the pi provider.

- **Header pill**: while work runs, a spinner and "N running" (top-level agents and workflows together; the
  tooltip names each one and what it is doing). When nothing runs, red "N failed", else amber "N need a look"
  (no report), else "N done". Click to open the panel.
- **Panel** "Subagents": a card per workflow, then a card per agent, running first. An agent card shows its
  status, type, duration, model, tokens and tool uses; clicking it opens its model, prompt (copyable), a one-line
  activity summary that expands into the steps, and its report. From there `Steer…` (running) or `Follow up…`
  (finished) drafts the instruction into the thread composer for you to send. A workflow card shows its status, a tick per agent,
  its description and its phases; clicking it opens the phases its script declares in `meta.phases`, its result and the agents it started.

Everything is read locally and read-only: bb thread events, the pi session files under
`~/.bb/pi-bridge-sessions/` and `~/.pi/agent/sessions/`, and pi-subagents' task files. See
[DESIGN.md](DESIGN.md).

## Install

```sh
cd bb/bb-plugin-pi-subagents && npm install && bb plugin build . && bb plugin install . --yes
```

Replacing the old Claude Code plugin: `bb plugin uninstall claude-subagents` first.

## Develop

`npm run typecheck`, `npm test`.
