// Αντίγραφο από το component dg-workflow (lib/admin/workflow.ts). Αλλαγές γίνονται εκεί πρώτα.
// Τύποι και διάταξη μιας ροής εργασίας. Χωρίς React: το χρησιμοποιούν και οι server σελίδες και ο καμβάς.
export type Tone = 'ok' | 'warn' | 'bad' | 'off';
export type WorkflowNode = {
  id: string; title: string;
  /** ο αριθμός του βήματος και τι μετρά, π.χ. 11 «αιτήματα» */
  count?: number; unit?: string;
  /** μία φράση για το αν πάει καλά, με χρώμα: «3 εκτός προθεσμίας» */
  note?: string; tone?: Tone;
  /** πόσες ενέργειες έχει το βήμα (φαίνονται όταν το ανοίξεις) */
  actions?: number;
  /** θέση στο πλέγμα του desktop· στο κινητό τα βήματα μπαίνουν σε μία στήλη με τη σειρά του πίνακα */
  col: number; row: number;
}
export interface WorkflowEdge { from: string; to: string; label?: string }

export const NODE_W = 13.5, NODE_H = 8.25, GAP_X = 2.5, GAP_Y = 3.5; // rem
type Side = 'l' | 'r' | 't' | 'b';
export interface Placed { nodes: { id: string; x: number; y: number }[]; edges: { id: string; from: string; to: string; label?: string; out: Side; in: Side; offset: number }[]; width: number; height: number }

/** Θέσεις σε px (rem = px ανά rem) και από ποια πλευρά φεύγει/φτάνει κάθε σύνδεση. */
export function layoutWorkflow(nodes: WorkflowNode[], edges: WorkflowEdge[], mobile: boolean, rem = 16): Placed {
  const w = NODE_W * rem, h = NODE_H * rem, gx = w + GAP_X * rem, gy = h + GAP_Y * rem;
  const minCol = Math.min(...nodes.map((n) => n.col)), minRow = Math.min(...nodes.map((n) => n.row));
  const at = new Map(nodes.map((n, i) => [n.id, mobile ? { x: 0, y: i * gy, i } : { x: (n.col - minCol) * gx, y: (n.row - minRow) * gy, i }]));
  let loops = 0;
  const placed = edges.flatMap((e, k) => {
    const a = at.get(e.from), b = at.get(e.to);
    if (!a || !b) return [];
    let out: Side = 'r', inn: Side = 'l', offset = 0;
    if (mobile) { if (b.i === a.i + 1) { out = 'b'; inn = 't'; } else { out = inn = 'r'; offset = (1.25 + loops++) * rem; } } // όποια σύνδεση πηδά βήμα ή γυρίζει πίσω περνά από το πλάι
    else if (a.y === b.y && b.x < a.x) { out = inn = 'b'; offset = 1.25 * rem; }
    else if (a.x === b.x) { out = b.y < a.y ? 't' : 'b'; inn = b.y < a.y ? 'b' : 't'; }
    return [{ id: `${e.from}-${e.to}-${k}`, from: e.from, to: e.to, label: e.label, out, in: inn, offset }];
  });
  const xs = [...at.values()];
  return { nodes: nodes.map((n) => ({ id: n.id, x: at.get(n.id)!.x, y: at.get(n.id)!.y })), edges: placed, width: Math.max(...xs.map((p) => p.x)) + w + (mobile ? (1.5 + loops) * rem : 0), height: Math.max(...xs.map((p) => p.y)) + h };
}
