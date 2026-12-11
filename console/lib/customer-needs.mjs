// Τι μπαίνει ΠΑΝΤΑ στην πρόταση προς τον πελάτη, χωρίς AI: ποια έτοιμα κομμάτια χρησιμοποιούμε, τι επιπλέον του προσφέρουν,
// και παράρτημα με τους κωδικούς που πρέπει να μας δώσει. Πηγή: τα component.json (πεδία fromCustomer, offer) μέσω του καταλόγου.
const short = (name) => String(name).split(/[:(]/)[0].trim();

/** @param {{reused?: {name: string}[]}} analysis @param {{families: any[]}} catalog @param {string} description */
export function customerNeeds(analysis, catalog, description = '') {
  const used = new Set((analysis?.reused || []).map((r) => String(r.name).replace(/[[\]]/g, '').trim()));
  const text = description.toLowerCase(), parts = [], offers = [], items = [], seen = new Set();
  for (const f of catalog?.families || []) {
    if (!f.ready) continue;
    const picked = used.has(f.id);
    let fits = false; try { fits = !!f.offer?.when && new RegExp(f.offer.when, 'i').test(text); } catch { /* λάθος regex σε manifest: αγνόησέ το */ }
    if (!picked && !fits) continue;
    const part = f.customerName || short(f.name);
    if (!seen.has(f.skill)) { seen.add(f.skill); parts.push({ skill: f.skill, name: part, tested: f.status === 'tested', picked }); if (f.offer?.text) offers.push({ skill: f.skill, text: f.offer.text, picked }); }
    // Ένα κομμάτι που προτείνεται μόνο από λέξη-κλειδί δεν ζητά κωδικούς: ο πελάτης δεν το έχει δεχτεί ακόμη.
    if (picked) for (const n of f.fromCustomer || []) if (!n.for || n.for === f.id) { const k = `${f.skill}|${n.what}`; if (!seen.has(k)) { seen.add(k); items.push({ part, what: n.what, where: n.where }); } }
  }
  return { parts, offers, items };
}

/** Το παράρτημα ως απλό κείμενο, έτοιμο να κολληθεί στο τέλος της πρότασης. Κενό όταν δεν χρειάζεται τίποτα. */
export function appendixText({ items }) {
  if (!items.length) return '';
  const by = new Map(); for (const i of items) by.set(i.part, [...(by.get(i.part) || []), i]);
  return ['ΠΑΡΑΡΤΗΜΑ: Τι θα χρειαστούμε από εσάς', '',
    ...[...by].flatMap(([part, list]) => [part, ...list.map((i) => `  • ${i.what}\n    Πού το βρίσκετε: ${i.where}`), '']),
    'Παρακαλούμε μη στείλετε κωδικούς με email. Θα σας δώσουμε ασφαλή τρόπο παράδοσης, και όπου γίνεται θα ζητήσουμε πρώτα κωδικούς δοκιμαστικού περιβάλλοντος.'].join('\n');
}
