#!/usr/bin/env bash
# Non-destructively install office agents/skills/hooks into a target project.
# Additive only: backs up the target .claude/, copies files that DON'T already exist,
# never overwrites, never edits the target's settings.json/CLAUDE.md. Prints a hook snippet.
#
# Usage: scripts/install-office.sh /path/to/target-project
set -uo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="${1:?usage: install-office.sh /path/to/target-project}"
[ -d "$TARGET" ] || { echo "target not found: $TARGET"; exit 1; }
TC="$TARGET/.claude"

# 1. backup
if [ -d "$TC" ]; then
  bk="$TARGET/.claude.backup-$(date +%Y%m%d-%H%M%S)"
  cp -a "$TC" "$bk"; echo "backed up existing .claude → $bk"
fi
mkdir -p "$TC/agents" "$TC/skills" "$TC/hooks"

added=0; skipped=0
copy_no_clobber(){ # $1 src file, $2 dest file
  if [ -e "$2" ]; then echo "  skip (exists): ${2#$TARGET/}"; skipped=$((skipped+1));
  else cp "$1" "$2"; echo "  add: ${2#$TARGET/}"; added=$((added+1)); fi
}

echo "agents:"; for f in "$SRC"/.claude/agents/*.md; do copy_no_clobber "$f" "$TC/agents/$(basename "$f")"; done
echo "office skills:"; for d in "$SRC"/.claude/skills/office-* "$SRC"/.claude/skills/corporate-memory-retrieval "$SRC"/.claude/skills/corporate-memory-update "$SRC"/.claude/skills/code-reuse-discovery "$SRC"/.claude/skills/repository-analysis "$SRC"/.claude/skills/dgproject-integration "$SRC"/.claude/skills/new-project-init; do
  [ -d "$d" ] || continue; n=$(basename "$d")
  if [ -e "$TC/skills/$n" ]; then echo "  skip (exists): .claude/skills/$n"; skipped=$((skipped+1)); else cp -a "$d" "$TC/skills/$n"; echo "  add: .claude/skills/$n"; added=$((added+1)); fi
done
echo "hooks:"; for f in "$SRC"/.claude/hooks/*.sh; do copy_no_clobber "$f" "$TC/hooks/$(basename "$f")"; done
chmod +x "$TC"/hooks/*.sh 2>/dev/null || true

echo ""
echo "--- added=$added skipped=$skipped ---"
echo "To enable the SessionStart context brief, add this to $TARGET/.claude/settings.json (merge, don't overwrite):"
cat <<'SNIP'
  "hooks": {
    "SessionStart": [
      { "hooks": [ { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/session-start-context.sh\"" } ] }
    ]
  }
SNIP
echo "Corporate memory stays central in the office; reach it via the corporate-memory-retrieval skill."
