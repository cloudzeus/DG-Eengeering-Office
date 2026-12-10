// Project analyst: the Principal Architect persona via the Claude API, with reusable
// knowledge auto-injected from local pgvector RAG (so you don't re-describe Box Now etc.).
import { search } from './rag.mjs';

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
  const cleaned = raw.replace(/^```(?:json)?\s*|\s*```$/g, '');
  // tolerant parse: fall back to the first {...} block if there's surrounding prose
  let parsed;
  try { parsed = JSON.parse(cleaned); }
  catch { const m = cleaned.match(/\{[\s\S]*\}/); if (!m) throw new Error('Το AI δεν επέστρεψε έγκυρο JSON'); parsed = JSON.parse(m[0]); }
  return { ...parsed, reuseHits: hits.map((h) => ({ title: h.title, score: h.score })) };
}
