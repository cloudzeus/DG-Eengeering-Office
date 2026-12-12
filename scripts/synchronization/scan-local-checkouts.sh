#!/usr/bin/env bash
# Find local git checkouts of cloudzeus repos and print   repo<TAB>folder.
# Read-only. Bounded depth. Output -> registry/projects/local-checkouts.tsv
# Usage: scripts/synchronization/scan-local-checkouts.sh [extra-root ...]
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 2
OUT=registry/projects/local-checkouts.tsv
ROOTS=(/Volumes/EXTERNALSSD /Volumes/EXTERNALSSD/PROJECTS /Volumes/EXTERNALSSD/DGSMART \
       /Volumes/EXTERNALSSD/EURONICS /Volumes/EXTERNALSSD/files "$HOME/EURONICS" "$HOME/Projects" "$@")
{
  printf 'repo\tfolder\n'
  for r in "${ROOTS[@]}"; do
    [ -d "$r" ] || continue
    while IFS= read -r g; do
      d=$(dirname "$g")
      url=$(git -C "$d" remote get-url origin 2>/dev/null)
      case "$url" in
        *github.com[:/]cloudzeus/*|*cloudzeus*) printf '%s\t%s\n' "$(basename "$url" .git)" "$d";;
      esac
    done < <(find "$r" -maxdepth 4 -type d -name .git 2>/dev/null)
  done | sort -u
} > "$OUT"
echo "wrote $OUT ($(($(wc -l <"$OUT")-1)) checkouts)"
