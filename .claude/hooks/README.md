# Continuous-Learning Hooks (Phase 6)

Native Claude Code hooks. **Safe, idempotent, opt-in** — they never block a session, write
nothing on start, and guard every missing file. They do NOT replace or conflict with your
existing global hooks (ponytail, claude-mem); the office only wires a hook in its **own
project** `settings.json`, and installs into other projects via `office-init` (non-destructive).

## Hooks
| Event | Script | Does | Safe? |
|---|---|---|---|
| SessionStart | `session-start-context.sh` | prints a short read-only brief: repo, next action, registry coverage, open findings; reminds to retrieve memory selectively | read-only, always exit 0 |
| Stop / SessionEnd (opt-in) | `session-end-summary.sh` | reminds to run `office-learn` and notes uncommitted work | read-only, always exit 0 |

## Lifecycle intent (how the office learns)
- **Start:** identify repo → point to relevant project context, standards, prior decisions,
  known risks (retrieval is selective, via the `corporate-memory-retrieval` skill — the hook
  only *points*, it does not bulk-load).
- **During:** agents capture significant decisions / reusable components / findings /
  contradictions as they go (via `corporate-memory-update`), with source refs.
- **End:** `office-learn` extracts verified knowledge (tasks, PRs, incidents, decisions);
  records outcomes + failed approaches; updates project + corporate memory. Only `verified`
  after tests / reliable source / human confirmation.

## Rules
- Selective, not exhaustive — don't save every conversation/tool output.
- No secrets/PII captured. No large context injected at start.
- Idempotent + version-compatible; failure of a hook must never fail the session.

## Install into another project (office-init)
`office-init` copies these scripts to the target `.claude/hooks/` and MERGES the hook
entries into the target `settings.json` **only if absent** — existing hooks are preserved
and backed up first.

## Ιστορικό εκδόσεων των components και backup της βάσης γνώσης (2026-12-11)

- `ingest-skills-if-stale.sh`: όταν αλλάξει κάποιο `SKILL.md` ή `component.json` στο `~/.claude/skills`, κάνει τοπικό commit εκεί
  (git χωρίς remote, μόνο `dg-*` και `geocoding`), ξαναγράφει τα skills στη μνήμη και παίρνει backup. Αν η αλλαγή μοιάζει να έχει
  μυστικό δεν κάνει commit και γράφει στο `state/.skills-ingest.log.warn`.
  Παλιά έκδοση ενός component: `git -C ~/.claude/skills log -- dg-mydata` και `git -C ~/.claude/skills checkout <commit> -- dg-mydata`.
- `backup-memory.sh`: `pg_dump` της βάσης γνώσης μέσα από το container `dg-office-db` σε `backups/memory/` (git-ignored, 14 τελευταία).
  Τρέχει μία φορά τη μέρα από το SessionStart και μετά από κάθε ενημέρωση μνήμης. Η εντολή επαναφοράς είναι στην κεφαλίδα του script.
  Η επαναφορά δοκιμάστηκε σε προσωρινή βάση στις 2026-12-11 (ίδιες γραμμές, η αναζήτηση δουλεύει).
- Και τα δύο τρέχουν μόνο όταν ανοίγει συνεδρία στο γραφείο ή χτίζεται ο κατάλογος, όχι με ρολόι.
- Δεύτερο αντίγραφο στο Synology (skill `dg-synology`): το `backup-memory.sh` στέλνει το dump της βάσης και το bundle των components
  στο `SYNOLOGY_BACKUP_DIR` (`/memory` και `/components`, 14 τελευταία), μόνο όταν στο `console/.env.local` υπάρχουν `SYNOLOGY_URL` και
  `SYNOLOGY_PASS`. Αποτυχία: `backups/nas-error.log` και προειδοποίηση στην αρχή της συνεδρίας. Τελευταία επιτυχία: `backups/nas-last-ok`.
  Επαναφορά components από bundle: `git clone backups/components/<αρχείο>.bundle`.
