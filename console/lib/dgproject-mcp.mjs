// Persistent client for the DGproject (A-Sisyphus) stdio MCP.
// Spawns the office launcher once, keeps the child alive, speaks newline-delimited
// JSON-RPC, and reuses the connection across requests. Singleton on globalThis so
// Next.js dev HMR does not spawn duplicates. Read-only usage in Phase 3.
import { spawn } from 'node:child_process';

const LAUNCHER = process.env.DGPROJECT_MCP_LAUNCHER
  || '/Volumes/EXTERNALSSD/DG-Engineering-Office/integrations/dgproject/launch-dgproject-mcp.sh';
const g = globalThis;

function createClient() {
  // The DGproject MCP must use ITS OWN DATABASE_URL (MySQL) from its .env — never the
  // console's pgvector DATABASE_URL. Drop it from the child env so DGproject's dotenv fills it.
  const childEnv = { ...process.env };
  delete childEnv.DATABASE_URL;
  const child = spawn('bash', [LAUNCHER], { env: childEnv, stdio: ['pipe', 'pipe', 'pipe'] });
  const pending = new Map();
  let nextId = 1, buf = '';

  child.stdout.on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      let msg; try { msg = JSON.parse(line); } catch { continue; }
      if (msg.id != null && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message || 'mcp error')) : resolve(msg.result);
      }
    }
  });
  child.stderr.on('data', () => {}); // launcher logs to state/dgproject-mcp.log
  child.on('exit', () => { if (g.__dgmcp_v2 === api) g.__dgmcp_v2 = null; for (const { reject } of pending.values()) reject(new Error('mcp exited')); });

  const send = (method, params) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error('mcp timeout')); } }, 60000);
  });

  const ready = (async () => {
    await send('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'dg-console', version: '1' } });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  })();

  const api = { send, ready };
  return api;
}

function client() { if (!g.__dgmcp_v2) g.__dgmcp_v2 = createClient(); return g.__dgmcp_v2; }

/** Call a DGproject MCP tool; returns the parsed JSON result (tools return JSON text). */
export async function callTool(name, args = {}) {
  const c = client();
  await c.ready;
  const res = await c.send('tools/call', { name, arguments: args });
  if (res?.isError) {
    const raw = res.content?.[0]?.text || `tool ${name} error`;
    let msg = raw; try { const e = JSON.parse(raw).error; if (e?.message) msg = `${e.message} (${e.code})`; } catch { /* plain text */ }
    throw new Error(msg);
  }
  const text = res?.content?.[0]?.text;
  if (typeof text !== 'string') return res;
  try { return JSON.parse(text); } catch { return text; }
}
