export function safeName(n: unknown): string;
export function taskDir(t: { id: string; title: string }): string;
export function taskDoc(t: any, qas?: any[]): string;
export function ticketsDoc(tickets: any[]): string;
export function threadDoc(title: string, thread: any[]): string;
export function indexDoc(i: { project: string; customer: string | null; today: string; counts: Record<string, number>; problems: string[] }): string;
