#!/usr/bin/env bash
# Backup της βάσης γνώσης (pgvector, container dg-office-db) σε backups/memory/ πάνω στον εξωτερικό δίσκο.
#   backup-memory.sh            παίρνει backup τώρα
#   backup-memory.sh --daily    παίρνει μόνο αν το τελευταίο είναι παλαιότερο από 20 ώρες (έτσι το καλεί το SessionStart)
# Μαζί φτιάχνει bundle των components και, αν έχει ρυθμιστεί Synology, στέλνει και τα δύο εκεί. Κρατά τα 14 πιο πρόσφατα παντού. Ο φάκελος είναι git-ignored: η μνήμη έχει και γνώση ανά έργο/πελάτη, δεν ανεβαίνει πουθενά.
# ΕΠΑΝΑΦΟΡΑ (σβήνει ό,τι έχει τώρα η βάση):
#   docker exec -i dg-office-db pg_restore -U <χρήστης> -d <βάση> --clean --if-exists < backups/memory/<αρχείο>.dump
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
DIR="$ROOT/backups/memory"; BOX="${OFFICE_DB_CONTAINER:-dg-office-db}"; ENVF="$ROOT/console/.env.local"
[ -f "$ENVF" ] || { echo "λείπει το console/.env.local"; exit 1; }
mkdir -p "$DIR"
if [ "$1" = "--daily" ] && [ -n "$(find "$DIR" -name '*.dump' -mmin -1200 -print -quit 2>/dev/null)" ]; then exit 0; fi
# χρήστης και όνομα βάσης από το DATABASE_URL· ο κωδικός δεν χρειάζεται (σύνδεση μέσα στο container) και δεν τυπώνεται ποτέ
URL=$(grep -E '^DATABASE_URL=' "$ENVF" | head -1 | sed -E 's/^DATABASE_URL=//; s/^["'"'"']//; s/["'"'"']$//')
U=$(printf '%s' "$URL" | sed -E 's#^[a-z]+://([^:@/]+).*#\1#'); DB=$(printf '%s' "$URL" | sed -E 's#^[a-z]+://[^/]+/([^?]+).*#\1#')
docker inspect -f '{{.State.Running}}' "$BOX" 2>/dev/null | grep -q true || { echo "το container $BOX δεν τρέχει: δεν πάρθηκε backup"; exit 1; }
OUT="$DIR/$DB-$(date +%Y%m%d-%H%M%S).dump"
if docker exec "$BOX" pg_dump -U "$U" -Fc "$DB" > "$OUT.part" 2>"$DIR/last-error.log" && [ -s "$OUT.part" ]; then
  mv "$OUT.part" "$OUT"; rm -f "$DIR/last-error.log"
  ls -1t "$DIR"/*.dump 2>/dev/null | tail -n +15 | while read -r f; do rm -f "$f"; done
  echo "backup: $OUT ($(du -h "$OUT" | cut -f1))"
  # Τα components (τοπικό git στο ~/.claude/skills) ως ένα αρχείο bundle: όλο το ιστορικό, επαναφορά με git clone <αρχείο>.
  CDIR="$ROOT/backups/components"; BUNDLE=""
  if [ -d "$HOME/.claude/skills/.git" ]; then mkdir -p "$CDIR"; BUNDLE="$CDIR/dg-components-$(date +%Y%m%d-%H%M%S).bundle"
    if git -C "$HOME/.claude/skills" bundle create "$BUNDLE" --all >/dev/null 2>&1; then ls -1t "$CDIR"/*.bundle | tail -n +15 | while read -r f; do rm -f "$f"; done; else rm -f "$BUNDLE"; BUNDLE=""; fi
  fi
  # Δεύτερο αντίγραφο στο Synology (skill dg-synology), μόνο αν έχει ρυθμιστεί στο console/.env.local. Η αποτυχία του δεν ακυρώνει το τοπικό backup.
  CLI="$HOME/.claude/skills/dg-synology/assets/synology/scripts/synology-cli.mjs"; NASLOG="$ROOT/backups/nas-error.log"
  if [ -f "$CLI" ] && grep -qE '^SYNOLOGY_URL=.+' "$ENVF" && grep -qE '^SYNOLOGY_PASS=.+' "$ENVF"; then
    NASDIR=$(grep -E '^SYNOLOGY_BACKUP_DIR=' "$ENVF" | head -1 | sed -E 's/^[^=]*=//; s/^["'"'"']//; s/["'"'"']$//'); NASDIR="${NASDIR:-/home/backups/dg-office}"
    : > "$NASLOG.new"
    (cd "$ROOT/console" && NODE_NO_WARNINGS=1 node --env-file=.env.local "$CLI" push "$OUT" --dir "$NASDIR/memory" --keep 14) 2>>"$NASLOG.new" || echo "δεν ανέβηκε: $(basename "$OUT")" >> "$NASLOG.new"
    [ -n "$BUNDLE" ] && { (cd "$ROOT/console" && NODE_NO_WARNINGS=1 node --env-file=.env.local "$CLI" push "$BUNDLE" --dir "$NASDIR/components" --keep 14) 2>>"$NASLOG.new" || echo "δεν ανέβηκε: $(basename "$BUNDLE")" >> "$NASLOG.new"; }
    if [ -s "$NASLOG.new" ]; then mv "$NASLOG.new" "$NASLOG"; else rm -f "$NASLOG.new" "$NASLOG"; date '+%F %T' > "$ROOT/backups/nas-last-ok"; fi
  else echo "Synology: δεν έχει ρυθμιστεί ακόμη, το backup έμεινε μόνο τοπικά"; fi
else rm -f "$OUT.part"; echo "ΤΟ BACKUP ΑΠΕΤΥΧΕ: δες $DIR/last-error.log"; exit 1; fi
