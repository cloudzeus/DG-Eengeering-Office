export const PROJECTS_ROOT: string;
export const LAYOUT: [string, string][];
export function slugify(s: string): string;
export function safeFileName(name: string): string;
export function readProject(dir: string): any;
export function writeProject(dir: string, patch: Record<string, unknown>): any;
export function scaffoldProject(o: { root?: string; slug: string; name: string; client?: string; description?: string }): string;
export function saveBrief(dir: string, name: string, buf: Buffer): string;
