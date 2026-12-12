#!/usr/bin/env bash
# SessionStart hook — prints a short, read-only context brief for the office.
# Safe + idempotent: no writes (except the background skills re-ingest when a skill changed), no network, guards every missing file, always exits 0.
# Keeps context SMALL (pointers, not content) per .claude/rules/cost.md.
ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
cd "$ROOT" 2>/dev/null || exit 0
say() { printf '%s\n' "$*"; }

say "── DG Engineering Office — session context ──"
# current repo (if inside a git repo)
repo=$(basename "$(git rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null)
[ -n "$repo" ] && say "repo: $repo   branch: $(git rev-parse --abbrev-ref HEAD 2>/dev/null)"

# build status
if [ -f state/execution-state.json ]; then
  na=$(grep -o '"next_action":[^}]*' state/execution-state.json 2>/dev/null | head -1 | cut -c1-200)
  [ -n "$na" ] && say "next: ${na#*: }"
fi
# registry coverage
if [ -f registry/repositories/index.json ]; then
  say "registry: $(grep -o '"total": *[0-9]*' registry/repositories/index.json | head -1 | grep -o '[0-9]*') repos, $(grep -o '"analyzed": *[0-9]*' registry/repositories/index.json | head -1 | grep -o '[0-9]*') deep-analyzed"
fi
# open decisions / things needing the human
[ -f reports/security-findings.md ] && say "⚠ open security findings: reports/security-findings.md (rotate keys)"

# η μνήμη μαθαίνει ό,τι άλλαξε στα skills (παρασκήνιο, μόνο αν άλλαξε κάτι)
(nohup bash "$ROOT/.claude/hooks/ingest-skills-if-stale.sh" >/dev/null 2>&1 &)
# η καθημερινή δουλειά (ingest, ιστορικό πελατών, backup) μία φορά τη μέρα στο παρασκήνιο: εδώ ή από το launchd, όποιο προλάβει
(nohup bash "$ROOT/.claude/hooks/daily.sh" --once-a-day >/dev/null 2>&1 &)
[ -f state/daily.log ] && grep -q "ΣΦΑΛΜΑ" <(tail -n 12 state/daily.log) && say "⚠ η καθημερινή δουλειά είχε σφάλμα: state/daily.log"
[ -f backups/memory/last-error.log ] && say "⚠ το τελευταίο backup της βάσης γνώσης απέτυχε: backups/memory/last-error.log"
[ -f backups/nas-error.log ] && say "⚠ το backup δεν ανέβηκε στο Synology: backups/nas-error.log"
[ -f state/.skills-ingest.log.warn ] && say "⚠ αλλαγές σε skills δεν μπήκαν στο ιστορικό (πιθανό μυστικό): state/.skills-ingest.log.warn"
say "Retrieve only relevant memory (skill: corporate-memory-retrieval). Respect scopes & approval gates (.claude/rules/)."
exit 0
