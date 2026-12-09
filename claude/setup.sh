#!/usr/bin/env bash
# setup.sh — symlink each shared skill in ../skills.map into Claude Code's user skills dir, and AGENTS.md as its global CLAUDE.md
set -euo pipefail

CLAUDE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(dirname "$CLAUDE_DIR")"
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

prune_dir() {
  local dir="$1"
  for link in "$dir"/*; do
    [[ -L "$link" && ! -e "$link" && "$(readlink "$link")" == "$REPO_DIR"/* ]] || continue
    rm "$link"
    echo "  ✗ removed stale link: $(basename "$link")"
  done
}

echo "Skills  ($TARGET_DIR)"
mkdir -p "$TARGET_DIR"

while read -r name _; do
  [[ -z "$name" || "$name" == \#* ]] && continue
  link_item "$REPO_DIR/skills/$name" "$TARGET_DIR/$name"
done < "$REPO_DIR/skills.map"
prune_dir "$TARGET_DIR"

echo ""
echo "Context  ($CONFIG_DIR)"
link_item "$CLAUDE_DIR/AGENTS.md" "$CONFIG_DIR/CLAUDE.md"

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

# Resumes the Claude Code sessions that herdr-revive's hooks recorded, once Herdr's core is back after a login.
if [[ "$(uname)" == "Darwin" ]]; then
  echo
  echo "Login item  (herdr-revive)"
  label="dev.agent-config.herdr-revive"
  plist="$HOME/Library/LaunchAgents/$label.plist"
  script="$CLAUDE_DIR/mods/herdr-revive/bin/herdr-revive"
  mkdir -p "$HOME/Library/LaunchAgents"
  rendered="$(sed -e "s|@SCRIPT@|$script|g" -e "s|@HOME@|$HOME|g" "$CLAUDE_DIR/mods/herdr-revive/$label.plist.in")"
  if [[ -f "$plist" && "$(cat "$plist")" == "$rendered" ]]; then
    echo "  ✓ already installed: $label"
  else
    printf '%s\n' "$rendered" > "$plist"
    launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$plist"
    echo "  ↗ installed: $label"
  fi
fi
