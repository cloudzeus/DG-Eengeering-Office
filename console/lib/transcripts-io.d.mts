export type MwSession = { id: string; at: string; text: string; aiSummary: string | null; title: string; app: string; secs: number | null; lang: string | null };
export type Library = {
  media: string;
  sessions(): MwSession[];
  session(id: string): MwSession | null;
  speakersOf(id: string): string[];
  audioOf(id: string): string | null;
  close(): void;
};
export const OFFICE: string;
export function openLibrary(): Library | null;
export function SEEN(): string;
export function INBOX(): string;
export function ALIASES(): string;
export function readJson<T>(file: string, fallback: T): T;
export function writeJson(file: string, value: unknown): void;
export function audit(action: string, note: string, refs?: (string | null | undefined | false)[]): void;
export function keepAudio(lib: Library, s: MwSession, who: string, o?: { dry?: boolean }): Promise<{ ref?: string; note?: string; local?: string }>;
export function fileConversation(i: {
  lib: Library; session: MwSession; summary: { title: string; summary: string; decisions?: string[]; actions?: string[]; topics?: string[] };
  customer: { id: string; short: string }; project?: { id: string; name: string } | null;
  people?: { person: string; contactId: string | null }[]; speakers?: string[]; by?: string | null; validation?: string; dry?: boolean;
}): Promise<{ rel: string; title: string; audio: string | null; audioNote: string | null }>;
export function TASKS(): string;
export function nas(): Promise<{ client: any; error: string }>;
