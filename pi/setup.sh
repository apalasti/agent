#!/usr/bin/env bash
# setup.sh — symlink the shared skills and pi's extensions, agents, themes and config/ files into pi's global config dir
set -euo pipefail

PI_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(dirname "$PI_DIR")"

PI_AGENT_DIR="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
PI_SKILLS_DIR="$PI_AGENT_DIR/skills"
PI_EXTENSIONS_DIR="$PI_AGENT_DIR/extensions"
PI_AGENTS_DIR="$PI_AGENT_DIR/agents"
PI_THEMES_DIR="$PI_AGENT_DIR/themes"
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

copy_item() {
  local src="$1"
  local dest="$2"

  if [[ -f "$dest" && ! -L "$dest" ]] && cmp -s "$src" "$dest"; then
    echo "  ✓ already copied: $(basename "$dest")"
    return
  fi

  if [[ -f "$dest" && ! -L "$dest" ]]; then
    echo "  ⚑ backing up existing $(basename "$dest") → $(basename "$dest").bak"
    mv "$dest" "$dest.bak"
  fi

  rm -f "$dest"
  cp "$src" "$dest"
  echo "  ⧉ copied: $(basename "$dest")"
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
echo "Themes  ($PI_THEMES_DIR)"
mkdir -p "$PI_THEMES_DIR"
for item in "$PI_DIR/themes/"*.json; do
  [[ -e "$item" ]] || continue
  link_item "$item" "$PI_THEMES_DIR/$(basename "$item")"
done
prune_dir "$PI_THEMES_DIR"

echo ""
echo "Config  ($PI_AGENT_DIR)"
while IFS= read -r -d '' item; do
  rel="${item#"$PI_DIR/config/"}"
  mkdir -p "$(dirname "$PI_AGENT_DIR/$rel")"
  case "$rel" in
    # pi-plan-mode opens its settings with O_NOFOLLOW and ignores a symlink.
    pi-plan-mode.json) copy_item "$item" "$PI_AGENT_DIR/$rel" ;;
    *) link_item "$item" "$PI_AGENT_DIR/$rel" ;;
  esac
done < <(find "$PI_DIR/config" -type f ! -name .DS_Store -print0)
prune_dir "$PI_AGENT_DIR"
prune_dir "$PI_AGENT_DIR/configs"

echo ""
echo "Done. Restart pi (or run /reload) to pick up changes."
echo ""
echo "Tip: once verified, remove stale backups with:"
echo "  find '$PI_AGENT_DIR' '$PI_SKILLS_DIR' '$PI_EXTENSIONS_DIR' '$PI_AGENTS_DIR' -maxdepth 1 -name '*.bak' | xargs rm -rf"
