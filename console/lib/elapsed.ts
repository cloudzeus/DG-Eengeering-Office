// Χρόνος που πέρασε, σε λέξεις, και πόσο αργεί. Χωρίς React: το χρησιμοποιούν server και client.
const H = 3_600_000;
export function fmtElapsed(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60_000)), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d} ${d === 1 ? 'μέρα' : 'μέρες'} ${h % 24} ώρ.`;
  if (h > 0) return `${h} ώρ. ${m % 60} λεπτά`;
  return `${m} λεπτά`;
}
/** Πόσο αργεί: κανονικά ως 2 μέρες, προσοχή ως 5, μετά καθυστέρηση. */
export const lateTone = (ms: number, warnH = 48, badH = 120) => ms >= badH * H ? 'bad' : ms >= warnH * H ? 'warn' : 'ok';
