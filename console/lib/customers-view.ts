// Ό,τι χρειάζονται οι οθόνες πελατών από τη βάση και το μητρώο. Μόνο ανάγνωση.
import fs from 'node:fs';
import path from 'node:path';
import type { PrismaClient } from '@prisma/client';
import { db as rawDb } from '@/lib/rag.mjs';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const db = () => rawDb() as PrismaClient;
const json = (rel: string) => { try { return JSON.parse(fs.readFileSync(path.join(OFFICE, rel), 'utf8')); } catch { return null; } };

export const listCustomers = () => db().customer.findMany({ orderBy: [{ keyAccount: 'desc' }, { short: 'asc' }], include: { companies: true, projects: true, contacts: true } });
export const getCustomer = (id: string) => db().customer.findUnique({ where: { id }, include: { companies: { orderBy: { createdAt: 'asc' } }, projects: { orderBy: { name: 'asc' } }, contacts: { orderBy: { name: 'asc' } } } });
export type CustomerFull = NonNullable<Awaited<ReturnType<typeof getCustomer>>>;

/** Πόσες εγγραφές μνήμης έχει κάθε πελάτης. */
export async function memoryCounts(): Promise<Record<string, number>> {
  const rows = await db().$queryRawUnsafe<{ customer: string; n: number }[]>(`SELECT customer, count(*)::int AS n FROM "MemoryChunk" WHERE customer IS NOT NULL GROUP BY 1`);
  return Object.fromEntries(rows.map((r) => [r.customer, r.n]));
}
/** Η μνήμη ενός πελάτη: πλήθος ανά έργο, φάκελοι NAS, και τα τελευταία που μπήκαν. */
export async function memoryOf(id: string) {
  const p = db();
  const byProject = await p.$queryRawUnsafe<{ project: string | null; n: number }[]>(`SELECT project, count(*)::int AS n FROM "MemoryChunk" WHERE customer = $1 GROUP BY 1`, id);
  const nas = await p.$queryRawUnsafe<{ n: number }[]>(`SELECT count(*)::int AS n FROM "MemoryChunk" WHERE customer = $1 AND "sourceRef" LIKE $2`, id, `memory/customers/${id}/nas/%`);
  const recent = await p.$queryRawUnsafe<{ title: string; project: string | null; updatedAt: Date; sourceRef: string }[]>(`SELECT title, project, "updatedAt", "sourceRef" FROM "MemoryChunk" WHERE customer = $1 AND "sourceRef" LIKE $2 ORDER BY "updatedAt" DESC LIMIT 6`, id, `memory/customers/${id}/feed/%`);
  return { byProject, total: byProject.reduce((a, r) => a + r.n, 0), nasFolders: nas[0]?.n ?? 0, recent };
}
export const pmsProjects = (): { id: string; name: string }[] => (json('registry/projects/pms-projects.json')?.projects ?? []).filter((x: { name: string }) => !/^E2E /.test(x.name));
export const repoNames = (): string[] => (json('registry/repositories/index.json')?.repositories ?? []).map((r: { name: string }) => r.name).sort((a: string, b: string) => a.localeCompare(b));
