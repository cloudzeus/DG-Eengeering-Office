// Text out of an uploaded file (PDF / plain text). Returns '' for formats we cannot read.
export async function extractText(name: string, buf: Buffer): Promise<string> {
  let text = '';
  if (/\.pdf$/i.test(name)) {
    const { extractText, getDocumentProxy } = await import('unpdf');
    const r = await extractText(await getDocumentProxy(new Uint8Array(buf)), { mergePages: true });
    text = Array.isArray(r.text) ? r.text.join('\n') : r.text;
  } else if (/\.(txt|md|json|csv|eml|html?)$/i.test(name)) {
    text = buf.toString('utf8');
  }
  return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
