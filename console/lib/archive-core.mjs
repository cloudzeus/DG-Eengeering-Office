// Ο φάκελος έργου στο NAS: εδώ μόνο η σύνθεση των κειμένων και των ονομάτων (χωρίς δίκτυο ή δίσκο), για να ελέγχεται με test.
import { slugOf } from './package-core.mjs';

const day = (d) => (d ? String(d).slice(0, 10) : 'χωρίς ημερομηνία');
const who = (u) => u?.name || u?.user?.name || u?.email || 'άγνωστος';
/** Όνομα αρχείου ασφαλές για το NAS: χωρίς κάθετους και χαρακτήρες ελέγχου, με όριο μήκους που κρατά την κατάληξη. */
export function safeName(n) {
  const s = String(n ?? '').replace(/[\/\\\0-\x1f:*?"<>|]+/g, '_').replace(/^\.+/, '').trim() || 'αρχείο';
  const dot = s.lastIndexOf('.'), ext = dot > 0 ? s.slice(dot).slice(0, 12) : '';
  return s.length > 120 ? s.slice(0, 120 - ext.length) + ext : s;
}
export const taskDir = (t) => slugOf(t.title, t.id);

/** Όλη η επικοινωνία μίας εργασίας σε ένα αρχείο: περιγραφή, σχόλια, ερωτήσεις και απαντήσεις, παραδόσεις. */
export function taskDoc(t, qas = []) {
  const comments = (t.comments ?? []).map((c) => `- ${day(c.createdAt)} · ${who(c.author ?? c.user)}${c.visibility === 'shared' ? ' (το βλέπει ο πελάτης)' : ''}: ${String(c.content ?? c.text ?? '').trim()}`);
  const qa = qas.map((q) => `- Ερώτηση (${q.askedBy}, ${day(q.askedAt)}): ${q.question}\n  ${q.answer ? `Απάντηση (${q.askedTo}, ${day(q.answeredAt)}): ${q.answer}` : `Χωρίς απάντηση ακόμη από: ${q.askedTo}`}`);
  const res = (t.resolutions ?? []).map((r) => `- ${day(r.submittedAt ?? r.createdAt)} · ${r.status ?? ''}\n  ${String(r.summary ?? '').trim()}${r.reviewFeedback ? `\n  Σχόλιο ελέγχου: ${r.reviewFeedback}` : ''}`);
  return [`# ${t.title}`, `Κατάσταση: ${t.status} · Δημιουργήθηκε: ${day(t.createdAt)}${t.completedAt ? ` · Ολοκληρώθηκε: ${day(t.completedAt)}` : ''} · id ${t.id}`,
    `## Περιγραφή\n${String(t.description ?? '').trim() || 'Δεν έχει περιγραφή.'}`,
    comments.length ? `## Σχόλια\n${comments.join('\n')}` : '', qa.length ? `## Ερωτήσεις και απαντήσεις\n${qa.join('\n')}` : '', res.length ? `## Παραδόσεις\n${res.join('\n')}` : '',
  ].filter(Boolean).join('\n\n') + '\n';
}

export function ticketsDoc(tickets) {
  return '# Αιτήματα πελάτη (tickets)\n\n' + (tickets.map((t) => `## ${t.code ?? ''} ${t.subject ?? t.aiTitle ?? ''}\nΚατάσταση: ${t.status} · Από: ${t.reporterName ?? 'άγνωστος'} · ${day(t.createdAt)}\n\n${String(t.description ?? t.body ?? '').trim()}`).join('\n\n') || 'Κανένα.') + '\n';
}

export function threadDoc(title, thread) {
  return `# Συζήτηση με το Claude: ${title}\n\n` + thread.map((m) => `**${m.who === 'me' ? 'Εσύ' : 'Claude'}:** ${m.text}${m.plan?.solution?.length ? `\n\nΗ λύση με απλά λόγια:\n${m.plan.solution.map((x) => `- ${x}`).join('\n')}` : ''}${m.plan?.steps?.length ? `\n\nΒήματα:\n${m.plan.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}` : ''}`).join('\n\n---\n\n') + '\n';
}

export function indexDoc({ project, customer, today, counts, problems }) {
  return [`# ${project}`, `Πελάτης: ${customer ?? 'δεν έχει οριστεί'} · Τελευταία ενημέρωση φακέλου: ${today}`,
    '## Τι έχει ο φάκελος', `- επικοινωνία/: ${counts.tasks} εργασίες (περιγραφή, σχόλια, ερωτήσεις, παραδόσεις), ${counts.tickets} αιτήματα πελάτη, ${counts.questions} ερωτήσεις προς τον πελάτη`,
    `- συνημμένα/: ${counts.files} αρχεία από το DGproject, ένας υποφάκελος ανά εργασία`, `- δικά-μου-αρχεία/: ${counts.mine} αρχεία που ανέβασες στην κονσόλα`,
    `- συζητήσεις-claude/: ${counts.threads} συζητήσεις`, `- αναφορές/: ${counts.reports} αναφορές υλοποίησης`,
    'Τα email δεν περιλαμβάνονται.', problems.length ? `## Τι δεν μπήκε\n${problems.map((p) => `- ${p}`).join('\n')}` : ''].filter(Boolean).join('\n\n') + '\n';
}
