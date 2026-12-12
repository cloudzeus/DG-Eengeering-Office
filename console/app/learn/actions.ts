'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { decide, undo } from '@/lib/lessons.mjs';
import { feedback } from '@/lib/rag.mjs';
import { appendAudit } from '@/lib/audit';

export async function decideAction(fd: FormData) {
  const id = String(fd.get('id') || ''), status = String(fd.get('status') || ''), note = String(fd.get('note') || '');
  let to = `/learn?done=${id}`;
  try {
    if (!status) throw new Error('Διάλεξε μία απάντηση.');
    const r = await decide(id, status, note);
    appendAudit({ agent: 'console-operator', action: 'memory.lesson.decide', scope: 'dg', refs: [r.file ?? `MemoryLesson:${id}`], note: `${r.label}${note ? ' · ' + note.slice(0, 200) : ''}`, approval: 'operator click' });
  } catch (e) { to = `/learn?err=${id}&msg=${encodeURIComponent(e instanceof Error ? e.message : String(e))}#l-${id}`; }
  revalidatePath('/learn'); redirect(to);
}

export async function undoAction(fd: FormData) {
  const id = String(fd.get('id') || '');
  if (await undo(id)) appendAudit({ agent: 'console-operator', action: 'memory.lesson.undo', scope: 'dg', refs: [`MemoryLesson:${id}`], approval: 'operator click' });
  revalidatePath('/learn'); redirect(`/learn#l-${id}`);
}

export async function verdictAction(fd: FormData) {
  const recallId = String(fd.get('recallId') || ''), v = String(fd.get('verdict') || ''), ref = fd.get('sourceRef'), title = fd.get('title');
  await feedback(recallId, v === 'helped' || v === 'not' ? v : null, (ref && title ? { sourceRef: String(ref), title: String(title) } : null) as never); // το rag.mjs δεν έχει τύπους που να βλέπει το tsc
  revalidatePath('/learn'); redirect(`/learn?tab=log#r-${recallId}`);
}
