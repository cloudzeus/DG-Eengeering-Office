// Καθαρή λογική της «μνήμης που μαθαίνει»: πόσο μετράει το ιστορικό μιας εγγραφής στην κατάταξη.
// Δεν αλλάζει ποτέ το περιεχόμενο της γνώσης, μόνο τη σειρά με την οποία εμφανίζεται.

/** Πόσο χρήσιμη έχει αποδειχθεί μια εγγραφή, 0..1. Χωρίς ιστορικό = 0.5 (ουδέτερο), ώστε λίγες ψήφοι να μη τη θάβουν ή την εκτοξεύουν. */
export const usefulness = (helped = 0, not = 0) => (helped + 1) / (helped + not + 2);
/** Τελική βαθμολογία: η ομοιότητα επί έναν συντελεστή 0.85..1.15. Η ομοιότητα μένει ο κύριος παράγοντας. */
export const WEIGHT = 0.3;
export const learnedScore = (similarity, helped = 0, not = 0) => similarity * (1 + WEIGHT * (usefulness(helped, not) - 0.5));
/** Ξαναταξινομεί υποψήφιους και κρατά τους k καλύτερους. `stats`: Map «sourceRef\ntitle» → { helped, not }. */
export function rerank(rows, stats, k) {
  return rows.map((r) => { const s = stats.get(`${r.sourceRef}\n${r.title}`) ?? { helped: 0, not: 0 }; return { ...r, helped: s.helped, notHelped: s.not, learned: learnedScore(r.score, s.helped, s.not) }; })
    .sort((a, b) => b.learned - a.learned).slice(0, k);
}
