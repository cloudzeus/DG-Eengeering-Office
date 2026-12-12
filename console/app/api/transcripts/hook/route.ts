import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { audit, OFFICE } from '@/lib/transcripts-io.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LOCK = () => path.join(OFFICE, 'state', '.transcripts-sync.lock');

/**
 * Το MacWhisper (Settings → Integrations → Custom Webhook) χτυπά εδώ μόλις τελειώσει μια
 * απομαγνητοφώνηση και στέλνει {title, transcript}. Δεν κρατάμε αυτό το κείμενο: η βάση του
 * MacWhisper έχει και id, ομιλητές, διάρκεια και ήχο — το webhook είναι απλώς το «ήρθε κάτι νέο».
 */
export async function POST(req: Request) {
  const want = process.env.TRANSCRIPTS_HOOK_TOKEN;
  if (want && req.headers.get('x-office-token') !== want) return Response.json({ ok: false, error: 'άκυρο token' }, { status: 401 });

  let title = '';
  try { title = String(((await req.json()) as { title?: string })?.title ?? '').slice(0, 200); } catch { /* το Test στέλνει ό,τι να 'ναι */ }

  // shortcut: αν τρέχει ήδη συγχρονισμός, αφήνουμε τον τρέχοντα να τελειώσει· αν δύο
  // απομαγνητοφωνήσεις τελειώσουν μαζί, η δεύτερη περιμένει το «Φέρε τις νέες» ή το daily.
  try { fs.mkdirSync(LOCK()); } catch { return Response.json({ ok: true, note: 'ο συγχρονισμός τρέχει ήδη' }); }

  const child = execFile(process.execPath, ['--env-file=.env.local', 'scripts/sync-transcripts.mjs'],
    { cwd: process.cwd(), timeout: 600_000, env: { ...process.env, NODE_NO_WARNINGS: '1' } },
    (err, stdout) => {
      fs.rmSync(LOCK(), { force: true, recursive: true });
      const last = String(stdout).trim().split('\n').pop() ?? '';
      audit('transcript.hook', `${title || '(χωρίς τίτλο)'} → ${err ? `σφάλμα: ${err.message.slice(0, 160)}` : last}`, ['macwhisper']);
    });
  child.unref();

  return Response.json({ ok: true });
}
