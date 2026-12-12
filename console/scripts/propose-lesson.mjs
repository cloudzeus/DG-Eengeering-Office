// Βάζει προτάσεις μαθημάτων στην ουρά έγκρισης του console. Δεν γράφει τίποτα στη μνήμη: αυτό γίνεται μόνο με έγκριση στο /learn.
// Χρήση (από console/): node --env-file=.env.local scripts/propose-lesson.mjs <αρχείο.json>   (ένα αντικείμενο ή πίνακας· πεδία: lib/lessons.d.ts → Proposal)
import fs from 'node:fs';
import { propose } from '../lib/lessons.mjs';
const items = [JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))].flat();
let bad = 0;
for (const p of items) try { const r = await propose(p); console.log(r.existing ? `υπάρχει ήδη (${r.status})` : 'στην ουρά', '·', p.title); } catch (e) { bad++; console.error(`ΑΠΟΡΡΙΦΘΗΚΕ · ${p.title}\n${e.message}`); }
process.exit(bad ? 1 : 0);
