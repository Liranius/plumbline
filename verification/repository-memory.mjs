// Opt-in readback. The root project's notes are never used as write probes.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';

import { memorySession } from './live-memory.mjs';
import { command, snapshot } from './support.mjs';

const root = realpathSync.native(join(import.meta.dirname, '..'));
const run = (cwd, script, ...args) =>
  JSON.parse(command(cwd, process.execPath, [join(root, 'scripts', script), ...args]).stdout);
const info = run(root, 'knowledge.mjs', 'bind');
assert.equal(info.project, 'plumbline');
const docs = join(root, 'docs');
assert.deepEqual(run(docs, 'knowledge.mjs', 'bind'), info);
const before = snapshot(info.notes);
const key = 'plumbline/decisions/example-boundary';
await memorySession(info, root, async (tool) => {
  const search = async (query) =>
    JSON.parse(
      await tool('search_notes', {
        query,
        search_type: 'text',
        output_format: 'json',
        compact: true,
        page_size: 5,
      }),
    ).results;
  assert((await search('example-boundary')).some((item) => item.permalink === key));
  assert.deepEqual(await search('absent' + randomUUID().replaceAll('-', '')), []);
  const fallback = run(root, 'knowledge-review.mjs', 'find', '反例', '--scope', 'current');
  assert(
    fallback.matches.items.some(
      (item) => item.path === 'docs/knowledge/decisions/example-boundary.md',
    ),
  );
});
await memorySession(info, docs, async (tool) => {
  const note = await tool('read_note', { identifier: key, include_frontmatter: true });
  for (const text of ['status: accepted', 'verification/dual-suite.mjs', '一次性副本'])
    assert(note.includes(text), 'Missing ' + text);
});
assert.deepEqual(snapshot(info.notes), before);
console.log('PASS Plumbline MCP search, empty-result fallback and fresh process readback');
