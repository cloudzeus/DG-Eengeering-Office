// Τρέχει το Claude Code ΤΟΠΙΚΑ για μία εργασία, σε δικό του κλαδί και δικό του αντίγραφο εργασίας (git worktree),
// και όταν τελειώσει κλείνει τον κύκλο: αναφορά στη συζήτηση, λύση στο DGproject για έγκριση, μάθημα στην ουρά της μνήμης.
// Ποτέ push, merge, deploy ή απομακρυσμένη εκτέλεση. Ο φάκελος δουλειάς του ιδιοκτήτη δεν αγγίζεται.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { callTool } from './dgproject-mcp.mjs';
import { appendAudit } from './audit';
import { propose } from './lessons.mjs';
import { qaScope } from './pms-qa-core.mjs';
import { ownerOfRepo, scopeOf } from './customers.mjs';
import { listCustomers } from './customers-view';
import { redactSecrets } from './case-core.mjs';
import { readThread, writeThread } from './case-files';
import { branchOf, reportDir, runDir } from './package';
import { MAX_RUNS, parseShortstat, runPrompt, runState } from './task-run-core.mjs';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
const AGENT = 'office-claude';
const git = (cwd: string, ...a: string[]) => execFileSync('git', ['-C', cwd, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const readJson = (f: string) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const readText = (f: string) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const msgOf = (e: unknown) => String((e as Error)?.message ?? e).split('\n')[0].slice(0, 200);

type Status = { pid: number; taskId: string; repo: string; title: string; projectName: string; folder: string; worktree: string; branch: string; base: string; startedAt: string; pms: string; manual?: boolean };

function runningCount() {
  const root = path.join(OFFICE, 'state/runtime/runs');
  let n = 0;
  try { for (const d of fs.readdirSync(root)) { const s = readJson(path.join(root, d, 'status.json')); if (s && !s.manual && !fs.existsSync(path.join(root, d, 'exit')) && alive(s.pid)) n++; } } catch { /* κανένα ακόμη */ }
  return n;
}

/** Το DGproject δέχεται λύση μόνο από εργασία ανατεθειμένη σε βοηθό και «σε εξέλιξη». Ό,τι δεν γίνεται, το λέμε· η δουλειά προχωρά. */
/** Το μάθημα ανήκει στον πελάτη του έργου, ώστε να το βλέπουν και τα άλλα έργα του (π.χ. κινητό και HDCtool)· χωρίς πελάτη μένει στο έργο. */
async function scopeFor(repo: string) {
  const own = ownerOfRepo(repo, await listCustomers().catch(() => []));
  return own ? scopeOf(own.customer) : qaScope(repo);
}

async function claim(taskId: string, feedback: string) {
  try {
    const t = await callTool('get_task', { task_id: taskId }); // πρώτα η ανάγνωση: χωρίς υπαρκτή εργασία δεν γράφεται τίποτα
    if (t?.status === 'done') return 'Η εργασία είναι ήδη κλειστή στο DGproject, οπότε δεν θα ενημερωθεί.';
    await callTool('register_agent', { agent_key: AGENT, display_name: 'Claude (γραφείο)' });
    if (t?.status === 'review') await callTool('request_changes', { task_id: taskId, feedback: feedback.slice(0, 9000) || 'Ξαναδουλεύεται από την κονσόλα του γραφείου.' });
    await callTool('assign_tasks', { task_ids: [taskId], agent_key: AGENT });
    await callTool('start_task', { task_id: taskId, agent_key: AGENT });
    return '';
  } catch (e) { return `Το DGproject δεν ενημερώθηκε (${msgOf(e)}). Η δουλειά τρέχει κανονικά, αλλά η λύση δεν θα κατατεθεί μόνη της.`; }
}

export async function startRun(i: { taskId: string; repo: string; title: string; projectName: string; folder: string | null; packageFile: string; feedback?: string }) {
  if (!i.folder || !fs.existsSync(path.join(i.folder, '.git'))) throw new Error('Το έργο δεν έχει τοπικό φάκελο με git σε αυτόν τον υπολογιστή.');
  const dir = runDir(i.taskId), cur = readJson(path.join(dir, 'status.json')) as Status | null;
  if (cur && !cur.manual && !fs.existsSync(path.join(dir, 'exit')) && alive(cur.pid)) throw new Error('Το Claude δουλεύει ήδη αυτή την εργασία.');
  if (runningCount() >= MAX_RUNS) throw new Error(`Τρέχουν ήδη ${MAX_RUNS} εργασίες. Περίμενε να τελειώσει μία.`);
  const branch = branchOf(i.taskId), worktree = path.join(OFFICE, 'state/runtime/worktrees', `${i.repo.replace(/[^\w.-]+/g, '-')}-${path.basename(dir)}`);
  if (!fs.existsSync(worktree)) {
    fs.mkdirSync(path.dirname(worktree), { recursive: true });
    const exists = (() => { try { git(i.folder!, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`); return true; } catch { return false; } })();
    git(i.folder, 'worktree', 'add', ...(exists ? [worktree, branch] : ['-b', branch, worktree, 'HEAD']));
  }
  fs.mkdirSync(dir, { recursive: true });
  const rep = reportDir(i.taskId);
  for (const f of ['exit', 'finalized.json', 'out.json', 'err.log']) fs.rmSync(path.join(dir, f), { force: true });
  fs.rmSync(rep, { recursive: true, force: true }); fs.mkdirSync(rep, { recursive: true });
  const pkg = path.join(rep, 'package.md'); fs.copyFileSync(i.packageFile, pkg); // το πακέτο μπαίνει εκεί που το Claude έχει δικαίωμα ανάγνωσης
  const pms = await claim(i.taskId, i.feedback ?? '');
  // Χωρίς MCP servers (κανένα εργαλείο προς τα έξω), χωρίς push/gh· γράφει μόνο στο αντίγραφό του και στον φάκελο της αναφοράς.
  const sh = 'claude -p "$OFFICE_PROMPT" --permission-mode acceptEdits --output-format json --strict-mcp-config --add-dir "$OFFICE_REPORT" '
    + '--allowedTools "Bash(git status:*)" "Bash(git diff:*)" "Bash(git log:*)" "Bash(git add:*)" "Bash(git commit:*)" "Bash(npm test:*)" "Bash(npm run test:*)" "Bash(npm run lint:*)" "Bash(npx tsc:*)" "Bash(node --test:*)" '
    + '--disallowedTools "Bash(git push:*)" "Bash(gh:*)" "Bash(git remote:*)" WebFetch WebSearch > "$OFFICE_RUN/out.json" 2> "$OFFICE_RUN/err.log"; echo $? > "$OFFICE_RUN/exit"';
  const child = spawn('/bin/sh', ['-c', sh], { cwd: worktree, detached: true, stdio: 'ignore', env: { ...process.env, OFFICE_PROMPT: runPrompt(pkg, branch), OFFICE_RUN: dir, OFFICE_REPORT: rep } });
  child.unref();
  const st: Status = { pid: child.pid!, taskId: i.taskId, repo: i.repo, title: i.title, projectName: i.projectName, folder: i.folder, worktree, branch, base: git(worktree, 'rev-parse', 'HEAD'), startedAt: new Date().toISOString(), pms };
  fs.writeFileSync(path.join(dir, 'status.json'), JSON.stringify(st, null, 1));
  appendAudit({ agent: 'console-operator', action: 'task-run-start', target: i.taskId, scope: qaScope(i.repo), refs: [branch], approval: 'operator click' });
  return { state: 'running', branch, startedAt: st.startedAt, note: pms };
}

/** Δουλειά που κάνεις εσύ στο Claude του IDE: η εργασία δηλώνεται «σε εξέλιξη» και περιμένουμε την αναφορά. Δεν ξεκινά καμία διεργασία. */
export async function beginManual(i: { taskId: string; repo: string; title: string; projectName: string; folder: string; feedback?: string }) {
  const dir = runDir(i.taskId), cur = readJson(path.join(dir, 'status.json')) as Status | null;
  if (cur && !cur.manual && !fs.existsSync(path.join(dir, 'exit')) && alive(cur.pid)) throw new Error('Το Claude της κονσόλας δουλεύει ήδη αυτή την εργασία.');
  const rep = reportDir(i.taskId);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['exit', 'finalized.json', 'out.json', 'err.log']) fs.rmSync(path.join(dir, f), { force: true });
  fs.rmSync(rep, { recursive: true, force: true }); fs.mkdirSync(rep, { recursive: true });
  const pms = await claim(i.taskId, i.feedback ?? '');
  let base = '', branch = '';
  try { base = git(i.folder, 'rev-parse', 'HEAD'); branch = git(i.folder, 'rev-parse', '--abbrev-ref', 'HEAD'); } catch { /* φάκελος χωρίς git: η αναφορά δουλεύει, οι αριθμοί μένουν μηδέν */ }
  const st: Status = { pid: 0, manual: true, taskId: i.taskId, repo: i.repo, title: i.title, projectName: i.projectName, folder: i.folder, worktree: i.folder, branch, base, startedAt: new Date().toISOString(), pms };
  fs.writeFileSync(path.join(dir, 'status.json'), JSON.stringify(st, null, 1));
  appendAudit({ agent: 'office-mcp', action: 'task-ide-start', target: i.taskId, scope: qaScope(i.repo), refs: [branch] });
  return { note: pms, branch };
}

/** Η αναφορά από το IDE: γράφεται εκεί που τη διαβάζει το κλείσιμο του κύκλου, και ο κύκλος κλείνει αμέσως. */
export async function finishManual(taskId: string, report: string, lesson?: unknown) {
  const rep = reportDir(taskId); fs.mkdirSync(rep, { recursive: true });
  fs.rmSync(path.join(runDir(taskId), 'finalized.json'), { force: true }); // νέα αναφορά για την ίδια εργασία κλείνει ξανά
  fs.writeFileSync(path.join(rep, 'result.md'), report);
  if (lesson && typeof lesson === 'object') fs.writeFileSync(path.join(rep, 'lesson.json'), JSON.stringify(lesson)); else fs.rmSync(path.join(rep, 'lesson.json'), { force: true });
  await runStatus(taskId);
  return readThread(taskId).at(-1)?.text ?? '';
}

export function stopRun(taskId: string) {
  const dir = runDir(taskId), st = readJson(path.join(dir, 'status.json')) as Status | null;
  if (!st || fs.existsSync(path.join(dir, 'exit'))) return false;
  if (!st.manual) try { process.kill(-st.pid, 'SIGTERM'); } catch { /* έχει ήδη τελειώσει */ }
  fs.writeFileSync(path.join(dir, 'exit'), 'stopped');
  return true;
}

/** Τι κάνει τώρα η εκτέλεση. Την πρώτη φορά που τη βρίσκει τελειωμένη, κλείνει τον κύκλο (μία φορά). */
export async function runStatus(taskId: string) {
  const dir = runDir(taskId), st = readJson(path.join(dir, 'status.json')) as Status | null;
  const exit = readText(path.join(dir, 'exit')).trim(), rep = reportDir(taskId), hasResult = fs.existsSync(path.join(rep, 'result.md'));
  const state = runState({ hasStatus: !!st, exit, alive: st ? alive(st.pid) : false, hasResult, finalized: fs.existsSync(path.join(dir, 'finalized.json')), manual: !!st?.manual });
  if (state === 'none' || state === 'finalized') return { state: state === 'none' ? 'none' : 'done' };
  if (state === 'running') return { state, branch: st!.branch, startedAt: st!.startedAt, manual: !!st!.manual };
  // Κλείδωμα πριν από οτιδήποτε άλλο: δύο ταυτόχρονα αιτήματα δεν καταθέτουν δύο φορές.
  try { fs.writeFileSync(path.join(dir, 'finalized.json'), JSON.stringify({ at: new Date().toISOString() }), { flag: 'wx' }); } catch { return { state: 'done' }; }

  const out = readJson(path.join(dir, 'out.json'));
  const report = redactSecrets((readText(path.join(rep, 'result.md')) || String(out?.result ?? '')).trim()).slice(0, 12000);
  const ok = !!report && exit !== 'stopped' && (exit === '0' || exit === '' || hasResult);
  let stats = { commits: 0, files: 0, added: 0, removed: 0, uncommitted: 0 }, commits: string[] = [], changed: string[] = [];
  if (st) try {
    commits = git(st.worktree, 'log', '--format=%h %s', `${st.base}..HEAD`).split('\n').filter(Boolean);
    changed = git(st.worktree, 'diff', '--name-only', `${st.base}..HEAD`).split('\n').filter(Boolean);
    stats = { commits: commits.length, ...parseShortstat(git(st.worktree, 'diff', '--shortstat', `${st.base}..HEAD`)), uncommitted: git(st.worktree, 'status', '--porcelain').split('\n').filter(Boolean).length };
  } catch { /* το αντίγραφο δεν διαβάζεται: μένουν μηδενικά */ }

  const notes: string[] = [];
  if (ok && st && !st.pms) try {
    await callTool('submit_resolution', { task_id: taskId, agent_key: AGENT, summary: report, changes: changed.slice(0, 400), commits: commits.slice(0, 90),
      remaining_issues: `Η δουλειά είναι στο κλαδί ${st.branch} (τοπικά, χωρίς push)${stats.uncommitted ? `, με ${stats.uncommitted} αρχεία χωρίς commit` : ''}.` });
    notes.push('Η λύση κατατέθηκε στο DGproject και περιμένει την έγκρισή σου στην αρχική.');
  } catch (e) { notes.push(`Η λύση δεν κατατέθηκε στο DGproject (${msgOf(e)}).`); }
  else if (ok && st?.pms) notes.push(st.pms.replace(' Η δουλειά τρέχει κανονικά, αλλά η λύση δεν θα κατατεθεί μόνη της.', ''));

  const lesson = readJson(path.join(rep, 'lesson.json'));
  if (ok && lesson && typeof lesson === 'object') try {
    // Ό,τι έμαθε δουλεύοντας σε έργο πελάτη μένει στο έργο αυτό, και γίνεται γνώση μόνο αν το εγκρίνεις στην ουρά.
    const r = await propose({ ...lesson, kind: 'lesson', scope: st ? await scopeFor(st.repo) : null, sourceTask: `pm-run:${taskId} · ${st?.projectName ?? ''} · ${st?.title ?? ''}`,
      validation: ['tested', 'source', 'assumption'].includes(lesson.validation) ? lesson.validation : 'assumption' } as any);
    notes.push(r.existing ? 'Το μάθημα που πρότεινε υπήρχε ήδη στην ουρά της μνήμης.' : 'Πρότεινε ένα μάθημα για τη μνήμη. Το εγκρίνεις ή το απορρίπτεις στη Μνήμη.');
  } catch (e) { notes.push(`Το μάθημα που πρότεινε δεν μπήκε στην ουρά (${msgOf(e)}).`); }

  const head = exit === 'stopped' ? 'Σταμάτησες την εκτέλεση.' : ok ? 'Το Claude τελείωσε τη δουλειά στο repo.' : 'Η εκτέλεση απέτυχε και δεν έβγαλε αναφορά.';
  const tail = !ok && exit !== 'stopped' ? `\n\n${redactSecrets(readText(path.join(dir, 'err.log')).trim().slice(-600) || String(out?.result ?? '').slice(0, 600) || 'Δεν υπάρχει μήνυμα σφάλματος.')}` : '';
  const text = `${head}${report ? `\n\n${report}` : ''}${tail}${notes.length ? `\n\n${notes.join('\n')}` : ''}`;
  writeThread(taskId, [...readThread(taskId), { who: 'agent', text, run: st ? { ...stats, branch: st.branch, worktree: st.worktree, ok } : undefined }]);
  if (st) import('./project-archive').then((m) => m.archiveSoon(st.repo, 'έκλεισε εργασία')).catch(() => {}); // η αναφορά και η συζήτηση πάνε αμέσως στον φάκελο του NAS
  appendAudit({ agent: 'console-operator', action: 'task-run-finish', target: taskId, scope: st ? qaScope(st.repo) : null, refs: st ? [st.branch] : [], result: ok ? 'ok' : exit || 'failed' });
  return { state: 'done' };
}

/** Ανοίγει το αντίγραφο εργασίας στο VS Code αυτού του υπολογιστή. Ο φάκελος διαβάζεται από την εκτέλεση, ποτέ από το αίτημα. */
export function openRun(taskId: string) {
  const st = readJson(path.join(runDir(taskId), 'status.json')) as Status | null;
  if (!st || !fs.existsSync(st.worktree)) throw new Error('Δεν υπάρχει αντίγραφο εργασίας για αυτή την εργασία.');
  try { execFileSync('open', ['-a', 'Visual Studio Code', st.worktree]); } catch { execFileSync('open', [st.worktree]); } // χωρίς VS Code ανοίγει ο φάκελος στο Finder
  return true;
}
