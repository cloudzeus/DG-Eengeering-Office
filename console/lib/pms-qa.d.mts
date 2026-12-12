export type Qa = { id: string; kind: 'customer' | 'task'; taskId: string | null; taskTitle: string | null; question: string; answer: string | null; askedAt: string; answeredAt: string; askedBy: string; askedTo: string };
export function projectQa(p: { pmsId: string | null; tasks?: { id: string; title: string }[] }): Promise<Qa[]>;
export function proposeQa(items: Qa[], o: { repo: string; projectName: string }): Promise<{ proposed: number; existing: number; skipped: string[]; open: number }>;
export function syncQa(p: { repo: string; pmsId: string | null; pmsName: string | null; tasks: { id: string; title: string }[] }): Promise<{ items: Qa[]; proposed: number; existing: number; skipped: string[]; open: number }>;
