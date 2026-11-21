#!/usr/bin/env bash
# setup.sh — symlink each skill in skills.map into Claude Code's user skills dir
set -euo pipefail

CLAUDE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${CLAUDE_SKILLS_DIR:-${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills}"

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
