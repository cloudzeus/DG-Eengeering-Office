import fs from 'node:fs';
import path from 'node:path';

const OFFICE_ROOT = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

/** Append one audit line (office-wide append-only log). Never throws fatally. */
export function appendAudit(entry: Record<string, unknown>) {
  try {
    const line = JSON.stringify({ ts: new Date().toISOString().slice(0, 10), via: 'console', ...entry }) + '\n';
    fs.appendFileSync(path.join(OFFICE_ROOT, 'state/audit.log.jsonl'), line);
  } catch { /* non-fatal */ }
}
