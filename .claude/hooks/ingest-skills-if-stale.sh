#!/usr/bin/env bash
# Ξαναγράφει τα skills στην εταιρική μνήμη ΜΟΝΟ αν άλλαξε κάποιο SKILL.md ή component.json από την τελευταία φορά.
# Καλείται στο παρασκήνιο από το SessionStart hook και από το build του καταλόγου. Πάντα exit 0.
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
STAMP="$ROOT/state/.skills-ingested"; LOCK="$ROOT/state/.skills-ingest.lock"
[ -f "$ROOT/console/.env.local" ] || exit 0
if [ -f "$STAMP" ] && [ -z "$(find "$HOME/.claude/skills" -maxdepth 2 \( -name SKILL.md -o -name component.json \) -newer "$STAMP" -print -quit 2>/dev/null)" ]; then exit 0; fi
mkdir "$LOCK" 2>/dev/null || exit 0   # τρέχει ήδη
trap 'rmdir "$LOCK" 2>/dev/null' EXIT
touch "$STAMP.new"
if (cd "$ROOT/console" && node --env-file=.env.local scripts/catalog-skills.mjs) >"$ROOT/state/.skills-ingest.log" 2>&1; then mv "$STAMP.new" "$STAMP"; else rm -f "$STAMP.new"; fi
exit 0
