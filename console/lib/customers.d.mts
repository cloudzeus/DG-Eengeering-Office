export function norm(s: unknown): string;
export function confirmed<T extends { validation: string }>(list: T[]): T[];
export function resolveCustomer<T>(text: string, list: T[]): T | null;
export function ownerOfRepo(repo: string, list: unknown[]): { customer: string; project: string } | null;
export function scopeOf(id: string): string;
export function latinId(s: string): string;
export function looksSecret(t: string): boolean;
export function pendingOf(c: unknown): string[];
