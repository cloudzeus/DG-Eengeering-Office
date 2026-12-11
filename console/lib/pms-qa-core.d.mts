import type { Qa } from './pms-qa.mjs';
export function normalizeQa(raw: unknown, kind: 'customer' | 'task', task?: { id: string; title: string } | null): Qa | null;
export function qaScope(repo: string): string;
export function qaRef(q: Qa): string;
export function qaProposal(q: Qa, o: { repo: string; projectName: string }): Record<string, string>;
export function qaContext(items: Qa[], taskId?: string | null): string;
