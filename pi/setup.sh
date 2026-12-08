#!/usr/bin/env bash
# setup.sh — symlink the shared skills and pi's extensions, agents, AGENTS.md and settings.json into pi's global config dir
set -euo pipefail

PI_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(dirname "$PI_DIR")"

PI_AGENT_DIR="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
PI_SKILLS_DIR="$PI_AGENT_DIR/skills"
PI_EXTENSIONS_DIR="$PI_AGENT_DIR/extensions"
PI_AGENTS_DIR="$PI_AGENT_DIR/agents"
CLAUDE_SKILLS_DIR="${CLAUDE_SKILLS_DIR:-${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills}"

link_item() {
  local src="$1"
  local dest="$2"

  if [[ -L "$dest" && "$(readlink "$dest")" == "$src" ]]; then
    echo "  ✓ already linked: $(basename "$dest")"
    return
  fi

  if [[ -e "$dest" && ! -L "$dest" ]]; then
    local backup="${dest}.bak"
    echo "  ⚑ backing up existing $(basename "$dest") → $(basename "$backup")"
    mv "$dest" "$backup"
  fi

  if [[ -L "$dest" ]]; then
    rm "$dest"
  fi

  ln -s "$src" "$dest"
  echo "  ↗ linked: $(basename "$dest")"
}

prune_dir() {
  local dir="$1"
  for link in "$dir"/*; do
    [[ -L "$link" && ! -e "$link" && "$(readlink "$link")" == "$REPO_DIR"/* ]] || continue
    rm "$link"
    echo "  ✗ removed stale link: $(basename "$link")"
  done
}

echo ""
echo "Skills  ($PI_SKILLS_DIR)"
mkdir -p "$PI_SKILLS_DIR"
while read -r name _; do
  [[ -z "$name" || "$name" == \#* ]] && continue
  [[ -d "$REPO_DIR/skills/$name" ]] || continue
  link_item "$REPO_DIR/skills/$name" "$PI_SKILLS_DIR/$name"
done < "$REPO_DIR/skills.map"
prune_dir "$PI_SKILLS_DIR"

# The shared skills read the tracker at this fixed Claude Code path, so pi needs it too.
echo ""
echo "Tracker  ($CLAUDE_SKILLS_DIR)"
mkdir -p "$CLAUDE_SKILLS_DIR"
for file in issue-tracker.md triage-labels.md; do
  link_item "$REPO_DIR/skills/$file" "$CLAUDE_SKILLS_DIR/$file"
done

echo ""
echo "Extensions  ($PI_EXTENSIONS_DIR)"
mkdir -p "$PI_EXTENSIONS_DIR"
for item in "$PI_DIR/extensions/"*; do
  [[ -e "$item" ]] || continue
  link_item "$item" "$PI_EXTENSIONS_DIR/$(basename "$item")"
done
prune_dir "$PI_EXTENSIONS_DIR"

echo ""
echo "Agents  ($PI_AGENTS_DIR)"
mkdir -p "$PI_AGENTS_DIR"
for item in "$PI_DIR/agents/"*.md; do
  [[ -e "$item" ]] || continue
  link_item "$item" "$PI_AGENTS_DIR/$(basename "$item")"
done
prune_dir "$PI_AGENTS_DIR"

echo ""
echo "Config  ($PI_AGENT_DIR)"
link_item "$PI_DIR/AGENTS.md" "$PI_AGENT_DIR/AGENTS.md"
link_item "$PI_DIR/settings.json" "$PI_AGENT_DIR/settings.json"

echo ""
echo "Done. Restart pi (or run /reload) to pick up changes."
echo ""
echo "Tip: once verified, remove stale backups with:"
echo "  find '$PI_AGENT_DIR' '$PI_SKILLS_DIR' '$PI_EXTENSIONS_DIR' '$PI_AGENTS_DIR' -maxdepth 1 -name '*.bak' | xargs rm -rf"
