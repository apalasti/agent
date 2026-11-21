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

# Installed from this folder as a local marketplace, so Claude Code reads each mod
# from the repo itself: after an edit, /reload-plugins picks it up.
echo
echo "Mods  (marketplace: $CLAUDE_DIR)"
if ! command -v claude >/dev/null; then
  echo "  ⚑ claude is not on PATH; skipping mods"
  exit 0
fi

installed="$(claude plugin list --json 2>/dev/null || true)"
for mod in "$CLAUDE_DIR"/mods/*/; do
  name="$(basename "$mod")"
  if grep -q "\"$name@agent-config\"" <<<"$installed"; then
    echo "  ✓ already installed: $name"
  else
    claude plugin install "$name" --marketplace "$CLAUDE_DIR" --scope user >/dev/null
    echo "  ↗ installed: $name"
  fi
done
