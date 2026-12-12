export const MAX_RUNS: number;
export function runState(i: { hasStatus: boolean; exit: string; alive: boolean; hasResult: boolean; finalized: boolean; manual?: boolean }): 'none' | 'running' | 'finished' | 'finalized';
export function parseShortstat(s: string): { files: number; added: number; removed: number };
export function runPrompt(packageFile: string, branch: string): string;
