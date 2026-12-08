# Claude Code config

Claude Code counterpart of the pi config in the repo root. It starts with Matt Pocock's skills, copied verbatim and changed only where [LEDGER.md](LEDGER.md) says. Skills taken from this repo's pi config (e.g. `show-me`) follow the same rule against their pi copy.

```bash
claude/setup.sh        # symlink skills into ~/.claude/skills (CLAUDE_SKILLS_DIR overrides) and AGENTS.md to ~/.claude/CLAUDE.md, install mods
claude/diff.sh [name]  # diff -ru Matt's upstream vs ours; only ledgered hunks should show
```

- `AGENTS.md`: global instructions, linked as `~/.claude/CLAUDE.md` because Claude Code does not read `AGENTS.md`.
- `skills.map`: one `<name> <upstream path>` per line (Matt's path, or `../<path>` for a skill copied from this repo), plus the `# baseline` commit of `mattpocock-skills/skills`.
- `skills/<name>/`: the skill as Claude Code loads it.
- `skills/issue-tracker.md`, `skills/triage-labels.md`: the local-markdown issue tracker that `wayfinder`, `to-spec`, `to-tickets`, `implement-spec` and `review-since` read from `~/.claude/skills/issue-tracker.md`. They are single files, so their `skills.map` names keep the `.md`.

## Adding a skill

1. Copy Matt's dir to `skills/<name>/` unchanged, commit, and add its line to `skills.map`.
2. Make each edit as whole-line changes, without reflowing Matt's text, and record it in `LEDGER.md`.
3. Run `claude/setup.sh`.

## Mods

`mods/<name>/` are Claude Code ports of the pi extensions in `../extensions/`, written as function-hook plugins:

- `worktree`: `/worktree [--branch <name>] [--from <ref>] <prompt>` creates a git worktree (via `git gtr` when the repo has a `.gtrconfig`, else beside the repo in `<repo>-worktrees/`) on a branch named from the prompt, moves this session into it with `EnterWorktree`, and sends the prompt. Unlike pi it keeps the current conversation rather than starting a fresh one.
- `git-diffstat`: `/diffstat [branch]` opens a pane with +/- line counts per folder and file since the fork point with another branch; without an argument it starts with a branch picker.
- `wayfinder`: `/wayfinder-pick [text]` opens a pane, as wide as a docked pane may be (45% of the terminal), listing every effort with a `.scratch/<effort>/map.md` and at least one ticket in `wayfinder/` (so a bug-hunt `map.md` is skipped), grouped under one heading per effort: one row per frontier ticket, its colored type over its number and full title (claimed ones last and marked), one research-run row, blocked tickets dimmed with the numbers of the tickets they wait on and not pickable, a `to-spec` hand-off row when nothing is left open, and "Chart a new map". Tab or the arrows move, Enter picks, Esc closes. A pick puts the matching `/wayfinder` or `/to-spec` prompt in the prompt box, with `[text]` after it, for you to edit and send. Unlike pi it carries no per-type prompt templates: the `wayfinder` skill already says how each ticket type is worked. It is not named `/wayfinder` because the skill owns that name.
- `herdr-revive`: for Claude Code inside Herdr desktop. `SessionStart` and `SessionEnd` hooks keep each terminal's session id and shell pid as `revive.*` labels in herdr-core; a clean exit clears them. After a reboot or a core stop, Herdr reopens each terminal as a plain shell. A login item (`dev.agent-config.herdr-revive`, `KeepAlive`, installed by `setup.sh`, log in `~/Library/Logs/herdr-revive.log`) runs `bin/herdr-revive` as a watcher. Every 5 seconds it checks the core socket (it never starts a stopped core), and types `cd <folder> && claude --resume <id>` once into each shell whose pid differs from the recorded one. A crash that leaves the shell alone is not resumed. `bin/herdr-revive --dry-run` prints what it would send. Needs `hc` and `jq` on PATH.

`setup.sh` installs them from this folder as the `agent-config` marketplace (`.claude-plugin/marketplace.json`). Claude Code reads an installed mod from the repo, so after editing one run `/reload-plugins`. Check a mod with `claude plugin validate claude/mods/<name>` and `claude plugin test claude/mods/<name>`.
