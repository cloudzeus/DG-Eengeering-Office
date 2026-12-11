// Καθαροί κανόνες για τις προτάσεις προς έγκριση. Μια πρόταση που δεν εξηγεί τον εαυτό της δεν φτάνει ποτέ στον άνθρωπο.
export const VALIDATION = { tested: 'Δοκιμάστηκε', source: 'Το γράφει η πηγή', assumption: 'Υπόθεση' };
const NEED = { question: 20, title: 8, statement: 20, why: 30, evidence: 20, ifYes: 20, ifNo: 20, sourceTask: 3 };
const NAME = { question: 'η ερώτηση', title: 'ο τίτλος', statement: 'τι θα θυμόμαστε', why: 'γιατί μετράει', evidence: 'από πού το ξέρουμε', ifYes: 'τι αλλάζει με το ναι', ifNo: 'τι γίνεται με το όχι', sourceTask: 'από ποια δουλειά βγήκε' };
/** Τι λείπει από μια πρόταση. Κενό = μπορεί να μπει στην ουρά. */
export function proposalProblems(p) {
  const out = [];
  for (const [k, min] of Object.entries(NEED)) if (typeof p?.[k] !== 'string' || p[k].trim().length < min) out.push(`Λείπει ή είναι πολύ σύντομο: ${NAME[k]}.`);
  if (!(p?.validation in VALIDATION)) out.push('Η τεκμηρίωση πρέπει να είναι tested, source ή assumption.');
  if (typeof p?.question === 'string' && !p.question.trim().endsWith(';')) out.push('Η ερώτηση πρέπει να είναι ερώτηση (να τελειώνει σε ερωτηματικό).');
  if (p?.scope != null && !/^(customer|project):[\w.-]+$/.test(p.scope)) out.push('Το πεδίο ισχύος είναι κενό (κοινή γνώση), customer:<id> ή project:<repo>.');
  if (!['lesson', 'merge', 'retire'].includes(p?.kind ?? 'lesson')) out.push('Άγνωστο είδος πρότασης.');
  if ((p?.kind === 'merge' || p?.kind === 'retire') && !(p.supersedesRef && p.supersedesTitle)) out.push('Το συμμάζεμα πρέπει να λέει ποια εγγραφή αρχειοθετεί.');
  if (/\b(sk-|ck_|cs_|Bearer\s)[\w-]{8,}|password\s*[:=]/i.test(JSON.stringify(p ?? {}))) out.push('Η πρόταση μοιάζει να περιέχει κλειδί ή κωδικό. Τα μυστικά δεν μπαίνουν ποτέ στη μνήμη.');
  return out;
}
/** Ποιες απαντήσεις προσφέρονται, με το τι σημαίνει η καθεμία. Υπόθεση δεν γίνεται «επιβεβαιωμένη» χωρίς να το πει ρητά ο άνθρωπος. */
export function choices(l) {
  if ((l.kind ?? 'lesson') !== 'lesson') return [
    { value: 'confirmed', label: l.kind === 'merge' ? 'Ναι, κράτα μόνο την πλήρη' : 'Ναι, αρχειοθέτησέ την', primary: true, means: 'Η εγγραφή παύει να εμφανίζεται στις αναζητήσεις. Το αρχείο της δεν σβήνεται και η απόφαση αναιρείται.' },
    { value: 'rejected', label: 'Όχι, άσ\' την όπως είναι', means: 'Δεν αλλάζει τίποτα και η πρόταση δεν ξαναγίνεται για την ίδια εγγραφή.' }];
  const conflict = !!l.supersedesRef, out = [];
  if (conflict) out.push({ value: 'confirmed', label: 'Ισχύει το νέο', primary: true, means: 'Το νέο γίνεται επιβεβαιωμένη γνώση. Το παλιό παύει να εμφανίζεται στις αναζητήσεις, χωρίς να σβηστεί.' },
    { value: 'kept-old', label: 'Ισχύει το παλιό', means: 'Το νέο απορρίπτεται. Το παλιό μένει όπως είναι.' },
    { value: 'both', label: 'Και τα δύο, σε άλλες περιπτώσεις', means: 'Κρατάμε και τα δύο. Γράψε στη σημείωση πότε ισχύει το καθένα, αλλιώς οι βοηθοί θα μπερδεύονται.', needsNote: true });
  else {
    out.push({ value: 'confirmed', label: l.validation === 'assumption' ? 'Το ξέρω, ισχύει' : 'Ναι, κράτα το', primary: l.validation !== 'assumption', means: l.validation === 'assumption' ? 'Το επιβεβαιώνεις εσύ με τη δική σου γνώση. Οι βοηθοί θα το θεωρούν δεδομένο.' : 'Γίνεται επιβεβαιωμένη γνώση. Οι βοηθοί θα το θεωρούν δεδομένο.' });
    out.push({ value: 'assumption', label: 'Κράτα το ως υπόθεση', primary: l.validation === 'assumption', means: 'Οι βοηθοί θα το βλέπουν με την ένδειξη «δεν έχει επιβεβαιωθεί» και θα το ελέγχουν πριν βασιστούν πάνω του.' });
  }
  out.push({ value: 'rejected', label: 'Όχι, είναι λάθος', means: 'Δεν μπαίνει στη μνήμη. Γράψε στη σημείωση τι είναι το σωστό, για να μην προταθεί ξανά.' });
  return out;
}
export const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9Ͱ-Ͽ]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'lesson';
/** Το αρχείο μνήμης ενός εγκεκριμένου μαθήματος, στη μορφή του memory/README. */
export function lessonFile(l, status, today) {
  const customer = l.scope?.startsWith('customer:') ? l.scope.slice(9) : null, project = l.scope?.startsWith('project:') ? l.scope.slice(8) : null;
  const id = `lesson-${slug(l.title)}`, rel = customer ? `memory/customers/${customer}/${id}.md` : `memory/experience/${id}.md`;
  const validation = status === 'assumption' ? 'assumption' : l.validation === 'tested' ? 'verified' : 'confirmed';
  const md = `---\nid: ${id}\ncategory: experience\nscope_company: dg\nscope_customer: ${customer ?? 'null'}\nscope_project: ${project ?? 'null'}\nsource_ref: ${l.sourceTask.replace(/\n/g, ' ')}\ncreated: ${today}\n${validation === 'assumption' ? '' : `verified: ${today}\n`}confidence: ${validation === 'verified' ? 'high' : validation === 'confirmed' ? 'medium' : 'low'}\nvalidation: ${validation}\nsensitivity: ${customer ? 'customer' : 'internal'}\nvalid: true\n---\n\n# ${l.title}\n\n${l.statement}\n${validation === 'assumption' ? '\n> Υπόθεση: δεν έχει επιβεβαιωθεί. Έλεγξέ το πριν βασιστείς πάνω του.\n' : ''}\n## Γιατί μετράει\n${l.why}\n\n## Από πού το ξέρουμε\n${l.evidence} (${VALIDATION[l.validation]})\n${l.note ? `\n## Σημείωση του υπευθύνου\n${l.note}\n` : ''}`;
  return { id, rel, md, validation, customer };
}
