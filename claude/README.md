# Claude Code config

Claude Code counterpart of the pi config in the repo root. It starts with Matt Pocock's skills, copied verbatim and changed only where [LEDGER.md](LEDGER.md) says. Skills taken from this repo's pi config (e.g. `show-me`) follow the same rule against their pi copy.

```bash
claude/setup.sh        # symlink skills into ~/.claude/skills (CLAUDE_SKILLS_DIR overrides) and AGENTS.md to ~/.claude/CLAUDE.md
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
