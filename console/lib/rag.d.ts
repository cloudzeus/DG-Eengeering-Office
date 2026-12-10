export type RagHit = { kind: string; sourceRef: string; title: string; body: string; scope: string | null; score: number };
export function search(query: string, k?: number): Promise<RagHit[]>;
export function embed(text: string, kind?: string): Promise<number[]>;
export function upsertChunk(c: { kind: string; sourceRef: string; title: string; body?: string; scope?: string | null }): Promise<void>;
export function clearAll(): Promise<void>;
export function count(): Promise<number>;
