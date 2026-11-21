# Claude Code config

Claude Code counterpart of the pi config in the repo root. It starts with Matt Pocock's skills, copied verbatim and changed only where [LEDGER.md](LEDGER.md) says.

```bash
claude/setup.sh        # symlink skills into ~/.claude/skills (CLAUDE_SKILLS_DIR overrides)
claude/diff.sh [name]  # diff -ru Matt's upstream vs ours; only ledgered hunks should show
```

- `skills.map`: one `<name> <Matt's path>` per line, plus the `# baseline` commit of `mattpocock-skills/skills`.
- `skills/<name>/`: the skill as Claude Code loads it.

## Adding a skill

1. Copy Matt's dir to `skills/<name>/` unchanged, commit, and add its line to `skills.map`.
2. Make each edit as whole-line changes, without reflowing Matt's text, and record it in `LEDGER.md`.
3. Run `claude/setup.sh`.
