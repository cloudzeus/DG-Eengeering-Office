// Text out of an uploaded file (PDF / Excel .xlsx / plain text). Returns '' for formats we cannot read.
export async function extractText(name: string, buf: Buffer): Promise<string> {
  let text = '';
  if (/\.pdf$/i.test(name)) {
    const { extractText, getDocumentProxy } = await import('unpdf');
    const r = await extractText(await getDocumentProxy(new Uint8Array(buf)), { mergePages: true });
    text = Array.isArray(r.text) ? r.text.join('\n') : r.text;
  } else if (/\.xlsx$/i.test(name)) {
    const { default: ExcelJS } = await import('exceljs');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as any);
    const out: string[] = [];
    wb.eachSheet((ws) => {
      out.push(`# Φύλλο: ${ws.name} (${ws.actualRowCount} γραμμές)`);
      ws.eachRow((row) => {
        const v = (row.values as any[]).slice(1).map((c) => c == null ? '' : typeof c === 'object' ? (c.text ?? c.result ?? (c.richText ? c.richText.map((r: any) => r.text).join('') : c instanceof Date ? c.toISOString().slice(0, 10) : '')) : String(c));
        out.push(v.join(' | '));
      });
    });
    text = out.join('\n');
  } else if (/\.(txt|md|json|csv|eml|html?)$/i.test(name)) {
    text = buf.toString('utf8');
  }
  return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
