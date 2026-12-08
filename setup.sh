#!/usr/bin/env bash
# setup.sh — install the shared skills and each harness's own config: pi, then Claude Code
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
"$REPO_DIR/pi/setup.sh"
echo ""
"$REPO_DIR/claude/setup.sh"
