// node --experimental-strip-types lib/elapsed.test.mjs
import assert from 'node:assert/strict';
import { fmtElapsed, lateTone } from './elapsed.ts';
const H = 3_600_000;
assert.equal(fmtElapsed(5 * 60_000), '5 λεπτά');
assert.equal(fmtElapsed(3 * H + 12 * 60_000), '3 ώρ. 12 λεπτά');
assert.equal(fmtElapsed(26 * H), '1 μέρα 2 ώρ.');
assert.equal(fmtElapsed(-1), '0 λεπτά');
assert.equal(lateTone(47 * H), 'ok'); assert.equal(lateTone(48 * H), 'warn'); assert.equal(lateTone(120 * H), 'bad');
console.log('elapsed ok');
