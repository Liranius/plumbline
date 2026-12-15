// The write probes in verifyLive run only in disposable repositories.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';

import { binding } from './continuity.mjs';
import { command, git, snapshot } from './support.mjs';

function setup(root, app, project, cache) {
  const info = binding(root, app, project, cache);
  const env = { PROJECT_MEMORY_CACHE: cache };
  const result = command(root, 'pnpm', ['run', 'knowledge:setup'], { env, timeout: 900_000 });
  const start = result.stdout.lastIndexOf('\n{');
  const doctor = JSON.parse(result.stdout.slice(start + 1));
  for (const [key, value] of Object.entries({
    version: info.version,
    worktree: root,
    project,
    knowledge: info.notes,
    settings: info.settings,
    sessionStartContext: true,
  }))
    assert.equal(doctor[key], value);
  assert(doctor.toolCount > 0);
  console.log(
    '  Basic Memory',
    doctor.version,
    project,
    '·',
    doctor.toolCount,
    'tools · SessionStart ready',
  );
  return info;
}

// Run the stdio command from the generated TOML, starting below the Git root.
// The small parser is specific to the bundled template, never a user project.
export function launcher(root) {
  const config = readFileSync(join(root, '.codex/config.toml'), 'utf8');
  const script = config.match(/command = "node"\s+args = \[\s*"-e",\s*"""(.+?)""",\s*\]/)?.[1];
  assert(script && config.includes('[mcp_servers.basic-memory]'), 'Check the generated MCP entry');
  return script;
}

export async function memorySession(info, cwd, action) {
  const child = spawn(process.execPath, ['-e', launcher(info.root)], {
    cwd,
    env: { ...process.env, PROJECT_MEMORY_CACHE: info.cache },
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let id = 0;
  let errors = '';
  const pending = new Map();
  const closed = new Promise((done) => child.once('close', done));
  const stop = (error) => {
    for (const p of pending.values()) p.reject(error);
  };
  child.on('error', stop);
  child.stdin.on('error', stop);
  child.stderr.on('data', (chunk) => {
    errors = (errors + chunk).slice(-1600);
  });
  child.on('close', () => stop(Error('MCP exited: ' + errors)));
  const lines = createInterface({ input: child.stdout });
  lines.on('line', (line) => {
    let reply;
    try {
      reply = JSON.parse(line);
    } catch {
      return;
    }
    const request = pending.get(reply.id);
    if (!request) return;
    if (reply.error || reply.result?.isError) request.reject(Error(line.slice(-1600)));
    else request.resolve(reply.result);
  });
  const send = (msg) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');
  const call = async (method, params) => {
    const key = ++id;
    let timer;
    try {
      return await new Promise((resolve, reject) => {
        if (child.exitCode !== null) return reject(Error('MCP unavailable: ' + errors));
        timer = setTimeout(() => reject(Error(method + ' timed out: ' + errors)), 120_000);
        pending.set(key, { resolve, reject });
        send({ id: key, method, params });
      });
    } finally {
      clearTimeout(timer);
      pending.delete(key);
    }
  };
  try {
    await call('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'plumbline-trial', version: '1' },
    });
    send({ method: 'notifications/initialized', params: {} });
    const { tools } = await call('tools/list', {});
    for (const name of ['list_memory_projects', 'write_note', 'read_note', 'search_notes'])
      assert(
        tools.some((t) => t.name === name),
        name,
      );
    const tool = async (name, args) => {
      const result = await call('tools/call', { name, arguments: args });
      return result.content[0].text;
    };
    const { projects } = JSON.parse(await tool('list_memory_projects', { output_format: 'json' }));
    assert.deepEqual(
      projects.map((p) => p.name),
      [info.project],
    );
    assert.equal(resolve(projects[0].path), info.notes);
    await action((name, args) => tool(name, { project: info.project, ...args }));
  } finally {
    child.stdin.end();
    const timer = setTimeout(() => child.kill(), 15_000);
    const status = await closed;
    clearTimeout(timer);
    assert.equal(status, 0, errors);
  }
}

export async function verifyLive(root, peer, project, app, cache) {
  const primary = setup(root, app, project, cache);
  const other = setup(peer, app, project, cache);
  assert.notEqual(primary.settings, other.settings);
  const ids = [randomUUID(), randomUUID()];
  const write = async (tool, id) => {
    const response = await tool('write_note', {
      title: id,
      content: 'Verification marker ' + id,
      directory: 'probes',
    });
    assert(response.includes(id), response);
  };
  const read = async (tool, id, expected) => {
    const note = await tool('read_note', { identifier: 'probes/' + id });
    if (expected) assert(note.includes('Verification marker ' + id), note);
    else assert(note.includes('Note Not Found') && !note.includes('Verification marker'), note);
  };
  await memorySession(primary, join(root, app, 'src'), async (tool) => {
    await write(tool, ids[0]);
    await read(tool, ids[0], true);
  });
  await memorySession(other, join(peer, app, 'src'), async (tool) => {
    await write(tool, ids[1]);
    await read(tool, ids[1], true);
    await read(tool, ids[0], false);
  });
  for (const [i, dir] of [root, peer].entries()) {
    const keys = Object.keys(snapshot(dir));
    assert(keys.includes('docs/knowledge/probes/' + ids[i] + '.md'));
    assert(!keys.some((k) => k.includes(ids[1 - i])));
  }
  const before = snapshot(root);
  const status = git(root, 'status', '--porcelain');
  const file = 'docs/knowledge/decisions/browser-checks.md';
  const record = readFileSync(join(root, file), 'utf8');
  const marker = record.match(/复核标识 ([\da-f-]{36})/)?.[1];
  assert(marker);
  await memorySession(primary, join(root, app, 'src'), async (tool) => {
    await read(tool, ids[0], true);
    await read(tool, ids[1], false);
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
    const results = await search('BrowserGate');
    const key = project + '/decisions/browser-checks';
    assert(
      results.some((r) => r.permalink === key),
      JSON.stringify(results),
    );
    const note = await tool('read_note', { identifier: key, include_frontmatter: true });
    for (const field of [
      marker,
      'status: accepted',
      'test.only',
      'supersedes [[BrowserGate]]',
      'playwright.config.ts',
      'eslint.config.ts',
      'tsconfig.json',
    ])
      assert(note.includes(field), note);
    const empty = await search('absent' + randomUUID().replaceAll('-', ''));
    assert.deepEqual(empty, []);
    const fallback = JSON.parse(
      command(root, process.execPath, [
        'scripts/knowledge-review.mjs',
        'find',
        '独占用例',
        '--limit',
        '5',
      ]).stdout,
    );
    assert.deepEqual(
      fallback.matches.items.map((item) => item.path),
      [file],
    );
  });
  assert.deepEqual(snapshot(root), before);
  assert.equal(git(root, 'status', '--porcelain'), status);
  console.log(
    '  separate checkouts · isolated writes, new MCP process readback and empty-search fallback passed',
  );
}
