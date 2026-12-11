import { test } from 'node:test';
import assert from 'node:assert/strict';
import { learnedScore, rerank, usefulness } from './memory-learn.mjs';

test('χωρίς ιστορικό δεν αλλάζει τίποτα', () => {
  assert.equal(usefulness(), 0.5); assert.equal(learnedScore(0.8), 0.8);
  const rows = [{ sourceRef: 'a', title: 't', score: 0.9 }, { sourceRef: 'b', title: 't', score: 0.8 }];
  assert.deepEqual(rerank(rows, new Map(), 2).map((r) => r.sourceRef), ['a', 'b']);
});
test('ό,τι βοήθησε ανεβαίνει, ό,τι δεν βοήθησε πέφτει, μέσα σε όρια', () => {
  const rows = [{ sourceRef: 'a', title: 't', score: 0.82 }, { sourceRef: 'b', title: 't', score: 0.8 }, { sourceRef: 'c', title: 't', score: 0.5 }];
  const stats = new Map([['a\nt', { helped: 0, not: 6 }], ['b\nt', { helped: 6, not: 0 }], ['c\nt', { helped: 99, not: 0 }]]);
  assert.deepEqual(rerank(rows, stats, 2).map((r) => r.sourceRef), ['b', 'a']); // η άσχετη «c» δεν περνά μπροστά όσες ψήφους κι αν έχει
  assert.ok(learnedScore(1, 1e6, 0) <= 1.15 + 1e-9 && learnedScore(1, 0, 1e6) >= 0.85 - 1e-9);
  assert.ok(learnedScore(0.8, 1, 0) < learnedScore(0.8, 5, 0)); // μία ψήφος μετρά λιγότερο από πέντε
});
