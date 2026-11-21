#!/usr/bin/env bash
# diff.sh [name...] — diff each skill's upstream against ours (all skills in skills.map by default)
# An upstream path starting with ../ is relative to claude/ (a skill copied from this repo), otherwise to Matt's clone.
set -uo pipefail

CLAUDE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MATT_DIR="${MATT_DIR:-$CLAUDE_DIR/../mattpocock-skills/skills}"
MAP="$CLAUDE_DIR/skills.map"

if [[ ! -d "$MATT_DIR/skills" ]]; then
  echo "Matt's clone not found at $MATT_DIR (set MATT_DIR)" >&2
  exit 2
fi

baseline="$(awk '$1 == "#" && $2 == "baseline" { print $3 }' "$MAP")"
head="$(git -C "$MATT_DIR" rev-parse --short HEAD)"
if [[ "$head" != "$baseline"* ]]; then
  echo "warning: Matt's clone is at $head, ledger baseline is $baseline" >&2
fi

status=0
while read -r name path; do
  [[ -z "$name" || "$name" == \#* ]] && continue
  if [[ $# -gt 0 && ! " $* " == *" $name "* ]]; then continue; fi
  src="$MATT_DIR/skills/$path"
  [[ "$path" == ../* ]] && src="$CLAUDE_DIR/$path"
  diff -ru "$src" "$CLAUDE_DIR/skills/$name" || status=1
done < "$MAP"
exit "$status"
