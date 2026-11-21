#!/usr/bin/env bash
# setup.sh — symlink each skill in skills.map into Claude Code's user skills dir, and AGENTS.md as its global CLAUDE.md
set -euo pipefail

CLAUDE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
TARGET_DIR="${CLAUDE_SKILLS_DIR:-$CONFIG_DIR/skills}"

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

echo "Skills  ($TARGET_DIR)"
mkdir -p "$TARGET_DIR"

while read -r name _; do
  [[ -z "$name" || "$name" == \#* ]] && continue
  link_item "$CLAUDE_DIR/skills/$name" "$TARGET_DIR/$name"
done < "$CLAUDE_DIR/skills.map"

echo ""
echo "Context  ($CONFIG_DIR)"
link_item "$CLAUDE_DIR/AGENTS.md" "$CONFIG_DIR/CLAUDE.md"
