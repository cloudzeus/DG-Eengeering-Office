import { NextRequest } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { planTask } from '@/lib/analyst.mjs';
import { callTool } from '@/lib/dgproject-mcp.mjs';
import { appendAudit } from '@/lib/audit';
import { creditUsed } from '@/lib/rag.mjs';
import { projectQa, proposeQa } from '@/lib/pms-qa.mjs';
import { decisionProposal, qaContext, qaScope } from '@/lib/pms-qa-core.mjs';
import { decide, propose, undo } from '@/lib/lessons.mjs';
import { db } from '@/lib/rag.mjs';
import { redactSecrets } from '@/lib/case-core.mjs';
import { buildPackage } from '@/lib/package';
import { readThread, writeThread } from '@/lib/case-files';
import { openRun, runStatus, startRun, stopRun } from '@/lib/task-run';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

/** Load the project's REAL analysis so the agent plans against the actual stack/DB (not a mysql stub). */
function projectAnalysis(repo: string, fallbackTitle: string) {
  let r: any = null;
  try { r = JSON.parse(fs.readFileSync(path.join(OFFICE, `reports/analysis/${repo}.json`), 'utf8')); } catch {}
  if (!r) return { summary: fallbackTitle, dbChoice: undefined as any };
  const dbs = `${(r.databases || []).join(' ')} ${r.architecture || ''}`.toLowerCase();
  const dbChoice = /postgres|pgvector|postgis/.test(dbs) ? 'postgres' : /mysql|mariadb/.test(dbs) ? 'mysql' : undefined;
  return { summary: r.business_domain || fallbackTitle, dbChoice, architecture: r.architecture, frameworks: r.frameworks || [], integrations: r.external_integrations || [], databases: r.databases || [] };
}

// Agent work on one task: draft an implementation plan, read/add comments, or start it.
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }

  try {
    if (b.action === 'plan') {
      const analysis = projectAnalysis(b.repo || '', b.title);
      // Ό,τι ρωτήθηκε και απαντήθηκε στο PMS για αυτή την εργασία ή προς τον πελάτη: ο βοηθός το διαβάζει πριν σχεδιάσει,
      // και οι απαντημένες μπαίνουν στην ουρά έγκρισης για να μείνουν στη μνήμη του έργου.
      const qa = b.pmsId ? await projectQa({ pmsId: b.pmsId, tasks: b.taskId ? [{ id: b.taskId, title: b.title }] : [] }) : [];
      const learned = qa.length && b.repo ? await proposeQa(qa, { repo: b.repo, projectName: b.projectName || b.repo }).catch(() => null) : null;
      const plan = await planTask({
        qa: qaContext(qa, b.taskId || null), scope: b.repo ? qaScope(b.repo) : null,
        task: { agent: b.agent || 'principal-software-architect', title: b.title, scope: b.scope || '' },
        description: b.feedback ? `${b.scope}\n\nΑνατροφοδότηση: ${b.feedback}` : (b.scope || b.title),
        analysis: analysis as any,
      });
      return Response.json({ plan, qa: { answered: qa.filter((q) => q.answer).length, open: qa.filter((q) => !q.answer).length, proposed: learned?.proposed ?? 0 } });
    }
    if (b.action === 'package') {
      if (!b.repo || !b.title) return Response.json({ error: 'repo και title χρειάζονται' }, { status: 400 });
      return Response.json(await buildPackage({ repo: b.repo, taskId: b.taskId, title: b.title, scope: b.scope, status: b.status, plan: b.plan }));
    }
    if (b.action === 'feed') {
      const feed = await callTool('get_task_feed', { task_id: b.taskId }).catch(() => []);
      return Response.json({ feed });
    }
    if (b.action === 'comment') {
      await callTool('add_task_comment', { task_id: b.taskId, comment: b.text });
      appendAudit({ agent: 'console-operator', action: 'task-comment', target: b.taskId });
      return Response.json({ ok: true });
    }
    if (b.action === 'start') {
      await callTool('start_task', { task_id: b.taskId });
      // Η έγκριση του σχεδίου είναι το σήμα: «βοήθησε» παίρνει μόνο ό,τι από τη μνήμη μπήκε στο σχέδιο με το όνομά του.
      const credited = b.recallId ? await creditUsed(b.recallId, b.reused || []).catch(() => 0) : 0;
      appendAudit({ agent: 'console-operator', action: 'task-start', target: b.taskId });
      return Response.json({ ok: true, credited });
    }
    if (b.action === 'decide') {
      // Το πάτημα του ιδιοκτήτη είναι η έγκριση: η απόφαση γράφεται κατευθείαν ως επιβεβαιωμένη γνώση του έργου (αρχείο + pgvector).
      if (!b.repo || !b.taskId || !b.title || !b.plan) return Response.json({ error: 'Χρειάζεται εργασία και πρόταση λύσης' }, { status: 400 });
      const p = decisionProposal({ repo: b.repo, projectName: b.projectName || b.repo, taskId: b.taskId, title: b.title, scope: b.scope, plan: b.plan, remarks: Array.isArray(b.remarks) ? b.remarks : [] }, new Date().toISOString().slice(0, 10));
      p.statement = redactSecrets(p.statement);
      const r = await propose(p as any);
      if (r.existing) { // νέα απόφαση για την ίδια εργασία αντικαθιστά την προηγούμενη
        if (r.status !== 'proposed') await undo(r.id);
        await db().memoryLesson.update({ where: { id: r.id }, data: { statement: p.statement, evidence: p.evidence } });
      }
      const done = await decide(r.id, 'confirmed');
      import('@/lib/project-archive').then((m) => m.archiveSoon(b.repo, 'τελική απόφαση')).catch(() => {});
      appendAudit({ agent: 'console-operator', action: 'task-decision-to-memory', target: b.taskId, scope: p.scope, refs: [done.file], approval: 'operator click' });
      return Response.json({ ok: true, file: done.file, replaced: r.existing });
    }
    if (b.action === 'run') {
      // Το πάτημα του ιδιοκτήτη ξεκινά το Claude Code τοπικά, σε κλαδί της εργασίας. Φτιάχνεται φρέσκο πακέτο με το τελευταίο σχέδιο.
      if (!b.repo || !b.taskId || !b.title) return Response.json({ error: 'Χρειάζεται έργο και εργασία' }, { status: 400 });
      const pack = await buildPackage({ repo: b.repo, taskId: b.taskId, title: b.title, scope: b.scope, status: b.status, plan: b.plan });
      return Response.json(await startRun({ taskId: b.taskId, repo: b.repo, title: b.title, projectName: b.projectName || b.repo, folder: pack.folder, packageFile: pack.file, feedback: b.feedback }));
    }
    if (b.action === 'runOpen' && b.taskId) return Response.json({ ok: openRun(String(b.taskId)) });
    if (b.action === 'runStatus' && b.taskId) return Response.json(await runStatus(String(b.taskId)));
    if (b.action === 'runStop' && b.taskId) { const stopped = stopRun(String(b.taskId)); appendAudit({ agent: 'console-operator', action: 'task-run-stop', target: b.taskId }); return Response.json({ stopped }); }
    if (b.action === 'thread' && b.taskId) return Response.json({ thread: readThread(String(b.taskId)) });
    if (b.action === 'saveThread' && b.taskId) { writeThread(String(b.taskId), b.thread); return Response.json({ ok: true }); }
    return Response.json({ error: 'unknown action' }, { status: 400 });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 }); }
}
