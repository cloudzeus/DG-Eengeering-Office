// Μητρώο πελατών: ποιος πελάτης, ποια repos, ποια έργα, ποιος φάκελος στο NAS.
// Λογική: πελάτης → εταιρίες → έργα → αρχεία, προδιαγραφές, γνώση. Καθαρές συναρτήσεις πάνω στις γραμμές των πινάκων
// Customer (+ companies, projects, contacts)· η βάση και το NAS είναι στο scripts/sync-customers.mjs.
/** Πεζά χωρίς τόνους, για να ταιριάζει το «ΚΟΛΛΕΡΗΣ» με το «κολλέρης». */
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Μόνο όσοι έχει επιβεβαιώσει ο ιδιοκτήτης μπαίνουν στη μνήμη. */
export const confirmed = (list) => list.filter((c) => c.validation === 'confirmed');

/** Ποιον πελάτη αφορά ένα κείμενο (όνομα έργου, περιγραφή, ερώτηση, διεύθυνση email, ΑΦΜ). null αν κανέναν ή αν ταιριάζουν δύο. */
export function resolveCustomer(text, list) {
  const t = norm(text);
  const hits = confirmed(list).filter((c) => t.includes(norm(c.id)) || t.includes(norm(c.short)) || (c.match && new RegExp(norm(c.match)).test(t))
    || (c.companies ?? []).some((co) => (co.afm && t.includes(co.afm)) || (co.domains ?? []).some((d) => t.includes('@' + norm(d)))) || (c.contacts ?? []).some((p) => p.email && t.includes(norm(p.email))));
  return hits.length === 1 ? hits[0] : null;
}
/** Σε ποιον πελάτη και έργο ανήκει ένα repo: μόνο από τα έργα του, ποτέ από μαντεψιά. */
export function ownerOfRepo(repo, list) {
  for (const c of confirmed(list)) for (const p of c.projects ?? []) if ((p.repos ?? []).includes(repo)) return { customer: c.id, project: p.id };
  return null;
}
/** Το scope της μνήμης για έναν πελάτη. */
export const scopeOf = (id) => `customer:${id}`;

const GR = { α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o' };
/** Λατινικό id από ελληνικό ή λατινικό όνομα: «Κολλέρης» → kolleris. */
export const latinId = (s) => norm(s).replace(/[α-ως]/g, (c) => GR[c] ?? '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
/** Κείμενο που μοιάζει να κουβαλά κωδικό ή κλειδί δεν μπαίνει στη μνήμη. */
export const looksSecret = (t) => /BEGIN [A-Z ]*PRIVATE KEY|(password|passwd|κωδικ[οό]ς|api[_-]?key|secret|token)\s*[:=]\s*\S{6,}|\b(sk|pk|ck|cs)_(live|test)?_?[A-Za-z0-9]{20,}/i.test(String(t));
/** Τι περιμένει τον ιδιοκτήτη σε έναν πελάτη: ό,τι λείπει ή είναι ακόμη πρόταση. */
export function pendingOf(c) {
  const out = [];
  for (const co of c.companies ?? []) { if (!co.afm) out.push(`Λείπει ΑΦΜ: ${co.name}`); if (!(co.domains ?? []).length) out.push(`Λείπει email domain: ${co.name}`); }
  if (!(c.companies ?? []).length) out.push('Δεν έχει καμία εταιρία');
  for (const p of c.projects ?? []) { if (!p.companyId) out.push(`Έργο χωρίς εταιρία: ${p.name}`); if (p.validation !== 'confirmed') out.push(`Έργο που θέλει έλεγχο: ${p.name}`); }
  if (!(c.contacts ?? []).length) out.push('Δεν έχει κανένα άτομο');
  for (const r of c.maybeRepos ?? []) out.push(`Repo που ίσως είναι δικό του: ${r}`);
  return out;
}
