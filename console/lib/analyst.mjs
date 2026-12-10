// Project analyst: the Principal Architect persona via the Claude API, with reusable
// knowledge auto-injected from local pgvector RAG (so you don't re-describe Box Now etc.).
import { search } from './rag.mjs';
import fs from 'node:fs';
import path from 'node:path';

const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');
/** Load a specialist agent's persona (system prompt) from .claude/agents/<name>.md. */
function agentPersona(name) {
  try {
    const md = fs.readFileSync(path.join(OFFICE, `.claude/agents/${name}.md`), 'utf8');
    return md.replace(/^---[\s\S]*?---\s*/, '').trim();
  } catch { return `You are the ${name} of the DG Engineering Office (DGsoft house stack).`; }
}
function parseJsonLoose(raw) {
  const c = raw.replace(/^```(?:json)?\s*|\s*```$/g, '');
  try { return JSON.parse(c); } catch { const m = c.match(/\{[\s\S]*\}/); if (!m) throw new Error('Το AI δεν επέστρεψε έγκυρο JSON'); return JSON.parse(m[0]); }
}

const KEY = () => process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY;

async function claude(system, user, maxTokens = 16000) {
  const key = KEY();
  if (!key) throw new Error('CLAUDE_API_KEY (ή ANTHROPIC_API_KEY) λείπει στο console/.env.local');
  const r = await fetch(process.env.ANTHROPIC_API_URL || 'https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.ANALYST_MODEL || 'claude-opus-5-5', // strong model; no temperature (rejected)
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
    signal: AbortSignal.timeout(180000),
  });
  if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error(`Claude ${r.status}: ${t.slice(0, 200)}`); }
  const d = await r.json();
  if (d.stop_reason === 'refusal') throw new Error('Claude refused');
  return (d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

const SYSTEM = `Είσαι ο Principal Software Architect του DG Engineering Office (solo engineer, DGsoft).
House stack: Next.js 16 App Router + React 19 + TypeScript, Tailwind + shadcn/DG design system,
Prisma. DB: MySQL 8 default· PostgreSQL (+pgvector) για multi-tenant SaaS/analytics/RAG. Auth:
Microsoft Entra/Azure AD (Auth.js) ή better-auth. Deploy: Docker + Coolify, Cloudflare, Bunny CDN,
Mailgun. Integrations: SoftOne ERP (two-step login→authenticate, win1253), Microsoft Graph, AADE,
Viva/Klarna, couriers (ELTA/ACS/DHL/Geniki/Box Now).
Σου δίνεται περιγραφή νέου έργου + ΣΧΕΤΙΚΑ ΕΠΑΝΑΧΡΗΣΙΜΟΠΟΙΗΣΙΜΑ από την εταιρική μνήμη. ΧΡΗΣΙΜΟΠΟΙΗΣΕ
τα υπάρχοντα components αντί να σχεδιάσεις νέα· μην ξαναπεριγράφεις ό,τι υπάρχει ήδη.
Απάντησε ΑΥΣΤΗΡΑ με JSON (ελληνικά στα κείμενα):
{"summary": string, "architecture": string, "dbChoice": "mysql"|"postgres", "reused": [{"name": string, "why": string}],
 "newComponents": [string], "integrations": [string], "openQuestions": [string], "risks": [string], "confidence": number}`;

/** Analyze a new project description. prior+feedback → refine the previous analysis. */
export async function analyzeProject({ description, feedback = null, prior = null }) {
  const hits = await search(description + (feedback ? '\n' + feedback : ''), 6);
  const reuseCtx = hits.map((h) => `- ${h.title} (${Math.round(h.score * 100)}%): ${h.body.slice(0, 160)}`).join('\n') || '(κανένα)';
  let user = `ΠΕΡΙΓΡΑΦΗ ΕΡΓΟΥ:\n${description}\n\nΣΧΕΤΙΚΑ ΕΠΑΝΑΧΡΗΣΙΜΟΠΟΙΗΣΙΜΑ (εταιρική μνήμη):\n${reuseCtx}`;
  if (prior && feedback) user += `\n\nΠΡΟΗΓΟΥΜΕΝΗ ΑΝΑΛΥΣΗ:\n${JSON.stringify(prior)}\n\nΑΝΑΤΡΟΦΟΔΟΤΗΣΗ (διόρθωσε ανάλογα):\n${feedback}`;
  user += `\n\nΑπάντησε με το JSON.`;
  const raw = await claude(SYSTEM, user, 16000);
  const parsed = parseJsonLoose(raw);
  return { ...parsed, reuseHits: hits.map((h) => ({ title: h.title, score: h.score })) };
}

const AGENTS = ['principal-software-architect', 'backend-engineer', 'frontend-engineer', 'database-engineer', 'integration-engineer', 'softone-engineer', 'ui-ux-designer', 'devops-engineer', 'qa-testing-engineer', 'ai-engineer', 'cybersecurity-engineer', 'technical-documentation-engineer'];
const ORCH_SYSTEM = `Είσαι ο Chief Engineering Orchestrator του DG Engineering Office. Σου δίνεται η ανάλυση ενός έργου. Σπάσε την υλοποίηση σε tasks, κάθε ένα ανατεθειμένο σε ΕΝΑΝ specialist agent από: ${AGENTS.join(', ')}.
Απάντησε ΑΥΣΤΗΡΑ με JSON: {"tasks":[{"agent": string, "title": string, "scope": string}]}. 6-12 tasks σε λογική σειρά εκτέλεσης (DB/architecture πρώτα, μετά backend/integration, μετά frontend, μετά QA/docs). Ο agent πρέπει να είναι ΑΚΡΙΒΩΣ ένα από τα παραπάνω ονόματα.`;

/** Break an approved project into specialist tasks (orchestrator). */
export async function decomposeProject({ description, analysis }) {
  const user = `ΑΝΑΛΥΣΗ ΕΡΓΟΥ:\n${JSON.stringify(analysis).slice(0, 7000)}\n\nΠΕΡΙΓΡΑΦΗ:\n${description}\n\nΔώσε το JSON tasks.`;
  const parsed = parseJsonLoose(await claude(ORCH_SYSTEM, user, 8000));
  return (parsed.tasks || []).filter((t) => AGENTS.includes(t.agent)).slice(0, 12);
}

/** A specialist agent drafts an implementation plan for its task (persona + RAG reuse). */
export async function planTask({ task, description, analysis }) {
  const persona = agentPersona(task.agent);
  const hits = await search(`${task.title}\n${task.scope}`, 5);
  const reuse = hits.map((h) => `- ${h.title}: ${h.body.slice(0, 150)}`).join('\n') || '(κανένα)';
  const sys = persona + `\n\n---\nΒγάλε ΣΧΕΔΙΟ ΥΛΟΠΟΙΗΣΗΣ για το task σου (ΟΧΙ εκτέλεση). Χρησιμοποίησε τα διαθέσιμα reusables· μην ξαναγράφεις ό,τι υπάρχει. Απάντησε ΑΥΣΤΗΡΑ με JSON:
{"steps":[string], "files":[{"path": string, "action": "create"|"modify", "what": string}], "reused":[string], "codeSketch": string, "risks":[string]}`;
  const user = `ΕΡΓΟ: ${description}\nΣΥΝΟΨΗ ΑΝΑΛΥΣΗΣ: ${analysis.summary}\nDB: ${analysis.dbChoice}\n\nTASK (${task.agent}): ${task.title}\nScope: ${task.scope}\n\nΣΧΕΤΙΚΑ REUSABLES (εταιρική μνήμη):\n${reuse}\n\nΔώσε το JSON σχέδιο.`;
  return parseJsonLoose(await claude(sys, user, 14000));
}

/** Compare implementations of the same component/pattern across repos and pick the best. */
export async function compareComponents({ component }) {
  const hits = await search(component, 8);
  const ctx = hits.map((h) => `[${h.kind}] ${h.title} (${Math.round(h.score * 100)}%): ${h.body.slice(0, 320)}`).join('\n\n') || '(καμία εγγραφή)';
  const sys = `Είσαι ο Principal Architect του DG Engineering Office. Σου δίνονται αποσπάσματα από την εταιρική μνήμη για ένα component/pattern που μπορεί να υπάρχει σε πολλά projects. Σύγκρινε τις υλοποιήσεις, αξιολόγησε και διάλεξε την ΚΑΛΥΤΕΡΗ (canonical), με βάση τους house κανόνες (π.χ. SoftOne two-step > one-step, webhooks fail-closed, no committed secrets). Απάντησε ΑΥΣΤΗΡΑ με JSON:
{"component": string, "implementations":[{"where": string, "pros":[string], "cons":[string], "score": number}], "best": string, "why": string, "recommendation": string}`;
  const user = `COMPONENT/PATTERN: ${component}\n\nΑΠΟΣΠΑΣΜΑΤΑ ΜΝΗΜΗΣ:\n${ctx}\n\nΔώσε το JSON σύγκρισης.`;
  return parseJsonLoose(await claude(sys, user, 9000));
}
