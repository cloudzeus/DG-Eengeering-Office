// Εβδομαδιαίο συμμάζεμα της μνήμης: προτείνει συγχωνεύσεις και αρχειοθετήσεις στο /learn. Δεν αλλάζει τίποτα μόνο του.
// Χρήση (από console/): node --env-file=.env.local scripts/memory-tidy.mjs
import { tidy } from '../lib/lessons.mjs';
const r = await tidy(); console.log(`${r.filter((x) => !x.existing).length} νέες προτάσεις, ${r.filter((x) => x.existing).length} υπήρχαν ήδη`); process.exit(0);
