// Ποια αρχεία της μνήμης διάβασε απευθείας ένας βοηθός (Read, Grep ή εντολή shell), από το μήνυμα του hook του Claude Code.
// Επιστρέφει μόνο διαδρομές τύπου memory/....md. Ποτέ περιεχόμενο.
import path from 'node:path';

export function memoryReads(event, office) {
  const t = event?.tool_name, i = event?.tool_input ?? {}, root = path.join(office, 'memory') + path.sep, out = new Set();
  const add = (p, base) => { const abs = path.resolve(base || office, String(p)); if (abs.startsWith(root) && abs.endsWith('.md')) out.add(path.relative(office, abs)); };
  if (t === 'Read') add(i.file_path);
  else if (t === 'Grep' && i.path) add(i.path);
  else if (t === 'Bash') for (const m of String(i.command ?? '').matchAll(/(>{1,2}\s*)?((?:[\w.~/-]*\/)?memory\/[\w./-]+\.md)/g)) if (!m[1]) { add(m[2], event.cwd); add(m[2]); } // ό,τι ακολουθεί «>» γράφεται, δεν διαβάζεται
  return [...out].filter((r) => !/(^|\/)(README|MEMORY)\.md$/.test(r));
}
export const readScope = (ref) => ref.match(/^memory\/customers\/([^/]+)\//)?.[1]?.replace(/^/, 'customer:') ?? null;
