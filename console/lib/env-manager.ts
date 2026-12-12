// Secure per-project .env.local management. Values are written to disk only — never returned,
// never logged, never sent anywhere. The operator types them in the browser; Claude never sees them.
import fs from 'node:fs';
import path from 'node:path';
import { listLocalFolders } from './folders';

export function folderOf(repo: string): string | null {
  return listLocalFolders().find((x) => x.repo === repo)?.folder || null;
}
const envPath = (folder: string) => path.join(folder, '.env.local');

export const validKey = (k: string) => /^[A-Z][A-Z0-9_]{1,63}$/.test(k);

/** Key NAMES present in the project's .env.local (never the values). */
export function listEnvKeys(folder: string): string[] {
  try {
    return fs.readFileSync(envPath(folder), 'utf8').split('\n')
      .map((l) => l.match(/^([A-Z][A-Z0-9_]*)=/)).filter(Boolean).map((m) => (m as RegExpMatchArray)[1]);
  } catch { return []; }
}

/** INTERNAL, server-only: read a value in order to USE it (e.g. run a migration).
 *  NEVER return this through an API response or log it. */
export function getEnvValue(folder: string, key: string): string | null {
  try {
    const line = fs.readFileSync(envPath(folder), 'utf8').split('\n').find((l) => l.startsWith(key + '='));
    return line ? line.slice(key.length + 1) : null;
  } catch { return null; }
}

/** Upsert one key. Returns only the resulting key list — never the value. */
export function setEnvKey(folder: string, key: string, value: string): string[] {
  const p = envPath(folder);
  let lines: string[] = [];
  try { lines = fs.readFileSync(p, 'utf8').split('\n'); } catch {}
  lines = lines.filter((l) => !l.startsWith(key + '='));
  while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
  lines.push(`${key}=${value}`);
  fs.writeFileSync(p, lines.join('\n') + '\n', { mode: 0o600 });
  return listEnvKeys(folder);
}
