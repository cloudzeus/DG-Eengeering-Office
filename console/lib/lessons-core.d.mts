export const VALIDATION: Record<string, string>;
export type Choice = { value: string; label: string; means: string; primary?: boolean; needsNote?: boolean };
export function proposalProblems(p: unknown): string[];
export function choices(l: { kind?: string; validation: string; supersedesRef?: string | null }): Choice[];
export function lessonFile(l: unknown, status: string, today: string): { id: string; rel: string; md: string; validation: string; customer: string | null };
export const slug: (s: string) => string;
