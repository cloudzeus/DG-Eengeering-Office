import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryReads, readScope } from './memory-read-core.mjs';
const O = '/office';
test('πιάνει Read, Grep και shell, μόνο μέσα στο memory/ και μόνο αναγνώσεις', () => {
  assert.deepEqual(memoryReads({ tool_name: 'Read', tool_input: { file_path: '/office/memory/engineering/standard-stack.md' } }, O), ['memory/engineering/standard-stack.md']);
  assert.deepEqual(memoryReads({ tool_name: 'Read', tool_input: { file_path: '/office/console/lib/rag.mjs' } }, O), []);
  assert.deepEqual(memoryReads({ tool_name: 'Read', tool_input: { file_path: '/office/memory/../.env' } }, O), []);
  assert.deepEqual(memoryReads({ tool_name: 'Bash', cwd: '/office/console', tool_input: { command: 'cat ../memory/corporate/a.md; sed -n 1,5p memory/b.md > /tmp/x; echo hi > memory/c.md' } }, O).sort(), ['memory/b.md', 'memory/corporate/a.md']);
  assert.deepEqual(memoryReads({ tool_name: 'Read', tool_input: { file_path: '/office/memory/README.md' } }, O), []);
  assert.equal(readScope('memory/customers/acme/lesson-x.md'), 'customer:acme'); assert.equal(readScope('memory/experience/x.md'), null);
});
