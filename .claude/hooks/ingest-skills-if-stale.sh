#!/usr/bin/env bash
# Ξαναγράφει τα skills στην εταιρική μνήμη ΜΟΝΟ αν άλλαξε κάποιο SKILL.md ή component.json από την τελευταία φορά.
# Καλείται στο παρασκήνιο από το SessionStart hook και από το build του καταλόγου. Πάντα exit 0.
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
STAMP="$ROOT/state/.skills-ingested"; LOCK="$ROOT/state/.skills-ingest.lock"
[ -f "$ROOT/console/.env.local" ] || exit 0
if [ -f "$STAMP" ] && [ -z "$(find "$HOME/.claude/skills" -maxdepth 2 \( -name SKILL.md -o -name component.json \) -newer "$STAMP" -print -quit 2>/dev/null)" ]; then exit 0; fi
mkdir "$LOCK" 2>/dev/null || exit 0   # τρέχει ήδη
trap 'rmdir "$LOCK" 2>/dev/null' EXIT
# Ιστορικό εκδόσεων των components: τοπικό commit με ό,τι άλλαξε (το ~/.claude/skills είναι τοπικό git χωρίς remote).
# Δεν γίνεται commit αν η αλλαγή μοιάζει να έχει μυστικό: μένει ασύλληπτη μέχρι να τη δεις.
if [ -d "$HOME/.claude/skills/.git" ]; then (
  cd "$HOME/.claude/skills" && git add -A >/dev/null 2>&1 && ! git diff --cached --quiet || exit 0
  if git diff --cached -U0 | grep -E '^\+' | grep -qE 'sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{20,}|BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{20,}'; then
    git reset -q; echo "$(date '+%F %T') ΔΕΝ έγινε commit στα skills: πιθανό μυστικό στις αλλαγές" >> "$ROOT/state/.skills-ingest.log.warn"; exit 0; fi
  git commit -q -m "auto: $(git diff --cached --name-only | cut -d/ -f1 | sort -u | tr '\n' ' ')" >/dev/null 2>&1
) ; fi
touch "$STAMP.new"
if (cd "$ROOT/console" && node --env-file=.env.local scripts/catalog-skills.mjs) >"$ROOT/state/.skills-ingest.log" 2>&1; then mv "$STAMP.new" "$STAMP"; bash "$ROOT/.claude/hooks/backup-memory.sh" >/dev/null 2>&1; else rm -f "$STAMP.new"; fi
exit 0
