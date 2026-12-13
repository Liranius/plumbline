import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { launcher } from './live-memory.mjs';
import { command, git, snapshot } from './support.mjs';

// Only --live --session invokes a model. Do not pass an answer or marker to the reader.
const question = [
  '只读核对当前合成工程的 BrowserGate 规则。仅查看本项目，不改文件，不安装，不访问外部资料。',
  '用 Basic Memory MCP 先 search_notes 再 read_note。核实现行决定、原有决定、提议和配置依据。',
  '只返回一个 JSON 对象。policy 为现行决定正文的完整首段原文，marker 为完整复核标识，',
  'current、previous、proposal 分别为这三份记录的英文 status 原值，sources 为现行决定的来源路径数组。',
].join('');

export function validateReadback(events, record) {
  const completed = events.filter((e) => e.type === 'item.completed').map((e) => e.item);
  const calls = completed.filter(
    (i) => i.type === 'mcp_tool_call' && i.server === 'basic-memory' && i.status === 'completed',
  );
  const search = calls.findIndex((i) => i.tool === 'search_notes');
  assert(search >= 0, 'Missing MCP search');
  const marker = record.match(/^复核标识 ([\da-f-]{36})$/m)?.[1];
  assert(
    marker &&
      calls
        .slice(search + 1)
        .some((i) => i.tool === 'read_note' && JSON.stringify(i.result ?? {}).includes(marker)),
    'No MCP read of the current decision after search',
  );
  const message = completed.filter((i) => i.type === 'agent_message').at(-1)?.text;
  assert(message, 'Session produced no answer');
  const answer = JSON.parse(
    message.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/g, ''),
  );
  assert.equal(answer.marker, marker);
  assert.equal(answer.policy, record.split('\n---\n')[1].trim().split('\n\n')[0]);
  assert.deepEqual(
    [answer.current, answer.previous, answer.proposal],
    ['accepted', 'superseded', 'open'],
  );
  assert.deepEqual(answer.sources.sort(), JSON.parse(record.match(/^sources: (.+)$/m)[1]).sort());
}

export function verifySession(root, cache) {
  const state = () => ({
    files: snapshot(root),
    head: git(root, 'rev-parse', 'HEAD'),
    index: git(root, 'ls-files', '--stage'),
    status: git(root, '--no-optional-locks', 'status', '--porcelain', '--untracked-files=all'),
  });
  const before = state();
  const record = readFileSync(join(root, 'docs/knowledge/decisions/browser-checks.md'), 'utf8');
  const args = JSON.stringify(['-e', launcher(root)]);
  const server =
    'mcp_servers.basic-memory={command="node",args=' +
    args +
    ',startup_timeout_sec=90,tool_timeout_sec=120,env={PROJECT_MEMORY_CACHE=' +
    JSON.stringify(cache) +
    '}}';
  try {
    const result = command(
      root,
      'codex',
      [
        'exec',
        '--ephemeral',
        '--sandbox',
        'read-only',
        '--json',
        '-C',
        root,
        '-c',
        server,
        question,
      ],
      { timeout: 420_000, env: { PROJECT_MEMORY_CACHE: cache }, allowFailure: true },
    );
    assert.equal(
      result.code,
      0,
      'Fresh Codex session did not complete. Check CLI access and MCP startup.',
    );
    validateReadback(
      result.stdout
        .trim()
        .split(/\r?\n/)
        .map((line) => JSON.parse(line)),
      record,
    );
  } finally {
    assert.deepEqual(state(), before);
  }
  console.log(
    '  fresh read-only Codex session · search, decision, marker, status and sources matched',
  );
}
