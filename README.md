# Agent Config

My personal coding-agent config for [Claude Code](https://claude.com/claude-code) and [pi](https://github.com/earendil-works/pi). Both load the same skills; each harness keeps its own extensions, instructions and settings.

## Setup

```bash
./setup.sh          # runs pi/setup.sh, then claude/setup.sh
pi/setup.sh         # pi only
claude/setup.sh     # Claude Code only
```

Each script symlinks, so edits in the repo apply at once (run `/reload` in pi, `/reload-plugins` in Claude Code). They are idempotent. An existing real file is backed up as `*.bak`.

## Structure

```
├── setup.sh            # runs both installers
├── skills/             # shared skills (→ ~/.claude/skills/ and ~/.pi/agent/skills/)
├── skills.map          # one "<name> <Matt's upstream path | local>" per skill, plus the # baseline commit
├── LEDGER.md           # every line where skills/ differs from Matt Pocock's skills, with its reason
├── diff.sh [name]      # diff Matt's upstream vs ours; only ledgered hunks should show
├── claude/             # Claude Code only: AGENTS.md (→ ~/.claude/CLAUDE.md), mods; see claude/README.md
├── pi/                 # pi only: config/, extensions/, agents/, themes/
└── templates/          # files to copy into a project, e.g. CODING_STANDARDS.md
```

### Shared skills

`skills/` starts from Matt Pocock's skills (cloned at `mattpocock-skills/skills/`, ignored) and changes them only where [LEDGER.md](LEDGER.md) says. The skill text is written for Claude Code (for example "call the Skill tool with X"); pi reads the same files. `skills/issue-tracker.md` and `skills/triage-labels.md` are not skills: the skills read them at `~/.claude/skills/`, and both installers link them there.

To add a skill: copy Matt's dir to `skills/<name>/` unchanged, add its line to `skills.map`, record each edit in `LEDGER.md`, and run `./setup.sh`.

### pi

`pi/setup.sh` links into `~/.pi/agent/` (`PI_CODING_AGENT_DIR` overrides):

- `skills/<name>` for every directory in `skills.map`
- `pi/extensions/*` → `extensions/`, `pi/agents/*.md` → `agents/`, `pi/themes/*.json` → `themes/`
- every file in `pi/config/` → the same path under `~/.pi/agent/`. To back up another config file, copy it into `pi/config/` at its relative path and run `pi/setup.sh`. Notable files:
  - `AGENTS.md`: pi's global instructions, separate from Claude Code's
  - `settings.json`: installed packages, model, theme
  - `subagents.json`, `web-search.json`, `ollama-cloud.json`, `pi-plan-mode.json`, `configs/session-name.json`: package settings
  - pi and its packages write into some of these files, so expect small git diffs.
  - `pi-plan-mode.json` is copied, not linked, because pi-plan-mode ignores a symlink. Copy changes back into the repo by hand.

Not in the repo: `auth.json` (log in to ollama-cloud again) and the Claude Code login that `pi-claude-bridge` uses.

It also removes links in those folders that point into this repo but no longer resolve.

## Workflow

The goal is an issue map detailed enough that one orchestrator can implement the feature with no human in the loop. Wayfinding comes first because at the start nobody knows how to build the feature, and there are many options to choose from.

For an idea too big and too foggy to plan in one session, the `wayfinder` skill charts it as a map of decision tickets under `.scratch/<effort>/` (`map.md` plus `wayfinder/` tickets), worked one per session until the way is clear:

```
loose idea → wayfinder → to-spec → to-tickets → implement-spec
```

`/wayfinder-pick` (Claude Code) and `/wayfinder` (pi) list the frontier tickets of every map and put the prompt for the one you pick in the prompt box. Skip wayfinding when the way is already clear: go straight to `to-spec`. The tracker format is in `skills/issue-tracker.md`.
