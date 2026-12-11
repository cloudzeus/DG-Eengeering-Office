#!/bin/bash
# Καθημερινή αποθήκευση του γραφείου, από το launchd (gr.dgsmart.office-daily), χωρίς Claude και χωρίς κόστος:
# 1) ξαναφορτώνει όλη τη μνήμη (registry, memory/, CLAUDE.md των έργων, skills): ingest μία φορά τη μέρα
# 2) φρεσκάρει το ιστορικό των πελατών (ευρετήριο NAS, εργασίες DGproject) και περνά τις νέες
#    συνομιλίες του MacWhisper σε σύνοψη + μνήμη πελάτη (ο ήχος στο NAS)
# 3) backup της βάσης γνώσης και των components, τοπικά και στο Synology
# Αν λείπει ο εξωτερικός δίσκος ή η βάση, σταματά ήσυχα: θα ξανατρέξει την επόμενη μέρα.
OFFICE="$(cd "$(dirname "$0")/../.." && pwd)"
LOG="$OFFICE/state/daily.log"
{
  echo "== $(date '+%Y-%m-%d %H:%M:%S')"
  docker inspect -f '{{.State.Running}}' dg-office-db 2>/dev/null | grep -q true || { echo "η βάση δεν τρέχει: παράλειψη"; exit 0; }
  [ "$1" = "--once-a-day" ] && [ "$(cat "$OFFICE/state/.daily-done" 2>/dev/null)" = "$(date +%F)" ] && { echo "έτρεξε ήδη σήμερα"; exit 0; }
  date +%F > "$OFFICE/state/.daily-done"
  (cd "$OFFICE/console" && NODE_NO_WARNINGS=1 npm run -s ingest | tail -n 3) || echo "ΣΦΑΛΜΑ: το ingest απέτυχε"
  (cd "$OFFICE/console" && NODE_NO_WARNINGS=1 node --env-file=.env.local scripts/sync-customers.mjs) || echo "ΣΦΑΛΜΑ: ο συγχρονισμός πελατών απέτυχε"
  (cd "$OFFICE/console" && NODE_NO_WARNINGS=1 node --env-file=.env.local scripts/sync-transcripts.mjs | tail -n 5) || echo "ΣΦΑΛΜΑ: οι συνομιλίες (MacWhisper) απέτυχαν"
  bash "$OFFICE/.claude/hooks/backup-memory.sh" || echo "ΣΦΑΛΜΑ: το backup απέτυχε"
} >> "$LOG" 2>&1
tail -n 400 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"
