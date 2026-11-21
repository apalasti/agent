# Agent Config

My personal [pi](https://github.com/earendil-works/pi) coding agent configuration — skills, extensions, and workflows symlinked into `~/.pi/agent/`.

## Setup

```bash
./setup.sh
```

This symlinks `skills/`, `extensions/` and `agents/` into the global pi config directories, and copies `workflows/` there: pi-subagents won't read a workflow through a symlink, so re-run it after editing a workflow. Idempotent — safe to re-run after adding new items. Existing files are backed up as `*.bak`.

Claude Code has its own installer, `claude/setup.sh`; see [claude/README.md](claude/README.md).

## Structure

```
├── setup.sh                        # Symlink installer
├── skills/                         # Global skills (→ ~/.pi/agent/skills/)
├── extensions/                     # Global extensions (→ ~/.pi/agent/extensions/)
├── agents/                         # Subagent definitions (→ ~/.pi/agent/agents/)
├── workflows/                      # Subagent workflow scripts (copied → ~/.pi/agent/workflows/)
├── claude/                         # Claude Code config: Matt's skills + ledgered edits (→ ~/.claude/skills/), mods
└── templates/                      # Files to copy into a project, e.g. CODING_STANDARDS.md for code-review
```

## Wayfinding

For an idea too big and too foggy to plan in one session, `wayfinder` charts it as a map of
decision tickets under `.scratch/<effort>/`, worked one per session until the way is clear:

```
loose idea → wayfinder → to-prd → to-issues → /orchestrate
```

The map is `MAP.md`; its tickets are `tickets/<NN>-<slug>.md`, typed `research` / `prototype` /
`grilling` / `seam` / `task` and blocked via `blocked-by` frontmatter. They live apart from `issues/` so the
`/orchestrate` picker doesn't try to implement them. Research tickets are read and closed by the
`research-run` workflow, which also follows the new questions their findings raise. When the map is exhausted, `to-prd` reads
it and the closed tickets into a PRD, and the effort rejoins the issue workflow below.

Skip it when the way is already clear — go straight to `to-prd`.

## Issue Workflow

Issues live in `.scratch/<feature>/issues/<NN>-<slug>.md` with YAML frontmatter:

```
needs-plan → ready-to-implement → done
```

`/orchestrate [01 03 04]` picks a batch of open issues (one is fine) and prefills the editor with an unattended run. The batch runs serially in the order its `## Blocked by` sections allow, each issue routed by status:

| Status | What happens |
|--------|-------------|
| `needs-plan` | `issue-planner` writes the plan, or stops the batch with one question |
| `ready-to-implement` | `issue-implementer` builds it by TDD; the orchestrator runs the checks and commits it |

Finished issues are reviewed in chunks by `code-review`. The run ends with a report and a `git reset --soft` undo; it never pushes.

## Adding new skills/extensions/agents

1. Create the skill directory in `skills/`, extension in `extensions/`, or agent `.md` in `agents/`
2. Run `./setup.sh` to symlink
3. Run `/reload` in pi
