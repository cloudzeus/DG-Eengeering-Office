import type { Qa } from './pms-qa.mjs';
export function normalizeQa(raw: unknown, kind: 'customer' | 'task', task?: { id: string; title: string } | null): Qa | null;
export function qaScope(repo: string): string;
export function qaRef(q: Qa): string;
export function qaProposal(q: Qa, o: { repo: string; projectName: string }): Record<string, string>;
export function qaContext(items: Qa[], taskId?: string | null): string;
export function decisionProposal(o: { repo: string; projectName: string; taskId: string; title: string; scope?: string; plan?: Record<string, any>; remarks?: string[] }, today: string): Record<string, string>;
