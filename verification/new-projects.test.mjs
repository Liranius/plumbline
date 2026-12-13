import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import test from 'node:test';

import { rejected } from './new-projects.mjs';
import { validateReadback } from './readback.mjs';

test('new-project verification cannot target an existing checkout, invoke a session implicitly or download a browser offline', () => {
  for (const args of [
    ['.'],
    ['--layout', '../web'],
    ['--session'],
    ['--offline', '--install-browser'],
  ]) {
    const result = spawnSync(
      process.execPath,
      [join(import.meta.dirname, 'new-projects.mjs'), ...args],
      { encoding: 'utf8', timeout: 10000 },
    );
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /Unexpected argument|Expected single|requires --live|Choose either/,
    );
    assert.doesNotMatch(result.stdout, /Verified ZIP/);
  }
});

test('only the requested file and diagnostic count as rejection', () => {
  const evidence = ['src/App.vue', /error TS2339:/];
  for (const [code, output] of [
    [0, 'src/App.vue error TS2339:'],
    [1, 'missing eslint'],
    [2, 'src/App.vue error TS2322:'],
    [2, 'tests/App.vue error TS2339:'],
  ]) {
    assert.throws(() => rejected({ code, output }, evidence));
  }
  rejected({ code: 2, output: 'src/App.vue(10,65): error TS2339: missing' }, evidence);
});

function example() {
  const marker = randomUUID();
  const record = '---\nsources: ["a","b"]\n---\n\napproved rule\n\n复核标识 ' + marker + '\n';
  const item = (fields) => ({ type: 'item.completed', item: fields });
  const call = { type: 'mcp_tool_call', server: 'basic-memory', status: 'completed' };
  const search = item({ ...call, tool: 'search_notes' });
  const read = item({ ...call, tool: 'read_note', result: { content: [{ text: record }] } });
  const answer = (overrides = {}) =>
    item({
      type: 'agent_message',
      text: JSON.stringify({
        marker,
        policy: 'approved rule',
        current: 'accepted',
        previous: 'superseded',
        proposal: 'open',
        sources: ['b', 'a'],
        ...overrides,
      }),
    });
  return { search, read, record, answer };
}

test('a correct-looking answer alone cannot prove a fresh MCP read', () => {
  const { record, search, read, answer } = example();
  validateReadback([search, read, answer()], record);
  for (const calls of [
    [],
    [read, search],
    [search, example().read],
    [search, { ...read, item: { ...read.item, status: 'failed' } }],
  ]) {
    assert.throws(() => validateReadback([...calls, answer()], record));
  }
});

test('readback rejects a stale nonce, unapproved rules and incomplete sources', () => {
  const { record, search, read, answer } = example();
  for (const change of [
    { marker: randomUUID() },
    { policy: 'old rule' },
    { proposal: 'accepted' },
    { previous: 'accepted' },
    { current: 'open' },
    { sources: ['a'] },
  ]) {
    assert.throws(() => validateReadback([search, read, answer(change)], record));
  }
});
