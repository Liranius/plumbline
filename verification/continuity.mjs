import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { command, git, snapshot } from './support.mjs';

const decision = 'docs/knowledge/decisions/browser-checks.md';
const sources = ['playwright.config.ts', 'tsconfig.json', 'eslint.config.ts'];
const reason = '防止独占用例跳过其他浏览器检查';
const source = sources[0];

function review(root, ...args) {
  const result = JSON.parse(
    command(root, process.execPath, ['scripts/knowledge-review.mjs', ...args]).stdout,
  );
  assert(result.complete, JSON.stringify(result.warnings));
  return result;
}

function commit(root, message, ...args) {
  git(root, 'add', '.');
  git(
    root,
    '-c',
    'user.name=Trial',
    '-c',
    'user.email=trial@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-qm',
    message,
    ...args,
  );
  return git(root, 'rev-parse', 'HEAD').trim();
}

export function binding(root, app, project, cache) {
  const launcher = join(root, 'scripts/knowledge.mjs');
  const bind = (cwd) =>
    JSON.parse(
      command(cwd, process.execPath, [launcher, 'bind'], { env: { PROJECT_MEMORY_CACHE: cache } })
        .stdout,
    );
  const info = bind(root);
  assert.deepEqual(bind(join(root, app, 'src')), info);
  assert.equal(info.root, root);
  assert.equal(info.project, project);
  assert.equal(info.notes, join(root, 'docs/knowledge'));
  assert.equal(info.cache, cache);
  assert.equal(
    JSON.parse(readFileSync(join(info.settings, 'config.json'))).projects[project].path,
    info.notes,
  );
  return info;
}

export function verifyHistory(root, project, app, cache) {
  binding(root, app, project, cache);
  const folder = join(root, 'docs/knowledge/decisions');
  mkdirSync(folder, { recursive: true });
  const note = (key, title, status, body) =>
    writeFileSync(
      join(folder, key + '.md'),
      [
        '---',
        'title: ' + title,
        'type: decision',
        'status: ' + status,
        'permalink: ' + project + '/decisions/' + key,
        'sources: ' + JSON.stringify(sources),
        '---',
        '',
        body,
        '',
      ].join('\n'),
    );
  note('legacy', 'BrowserGate', 'superseded', '旧方案允许在 CI 中运行 test.only。');
  note(
    'browser-checks',
    'Browser coverage policy',
    'accepted',
    'BrowserGate 现行决定。CI 必须拒绝 test.only，' +
      reason +
      '。每套测试均须纳入类型检查及 Playwright 专用 Lint 规则。' +
      '\n\n复核标识 ' +
      randomUUID() +
      '\n\n## Relations\n\n- supersedes [[BrowserGate]]',
  );
  note(
    'proposal',
    'BrowserGate proposal',
    'open',
    '草案提议允许在 PR 上临时使用 test.only，尚未获批。',
  );
  const base = commit(root, 'docs: record the browser checks decision');
  const changed = (report) => {
    const item = report.candidates.items.find((n) => n.path === decision);
    assert.deepEqual(item?.changedSources, [source]);
    assert.deepEqual(item.sources, sources);
  };
  appendFileSync(join(root, source), '\n// Require every browser scenario in CI.\n');
  changed(review(root, 'check'));
  commit(root, 'test: clarify the browser check policy');
  appendFileSync(join(root, 'README.md'), '\nRun the browser test on a free local port.\n');
  const stale = commit(root, 'docs: mark a review boundary');
  assert.equal(review(root, 'check', '--since', 'HEAD~1').candidates.total, 0);
  changed(review(root, 'check', '--since', base));
  const head = commit(root, 'docs: reword the review boundary', '--amend');
  assert.notEqual(stale, head);
  assert.equal(git(root, 'rev-parse', stale + '^{tree}'), git(root, 'rev-parse', 'HEAD^{tree}'));
  const before = snapshot(root);
  const rejected = command(root, 'pnpm', ['run', 'knowledge:check', '--since', stale], {
    allowFailure: true,
  });
  assert(
    rejected.code > 0 &&
      rejected.output.includes(stale + ' is not an ancestor of HEAD') &&
      rejected.output.includes('--all'),
    rejected.output,
  );
  assert.equal(review(root, 'check', '--since', 'HEAD').candidates.total, 0);
  changed(review(root, 'check', '--since', base));
  const all = review(root, 'check', '--all');
  assert.equal(all.historicalSkipped, 1);
  assert.equal(all.candidates.total, 2);
  assert(all.candidates.items.some((n) => n.path === decision));
  const find = (scope) =>
    review(root, 'find', 'BrowserGate', '--scope', scope, '--limit', '5').matches.items;
  assert.deepEqual(
    find('current').map((n) => n.path),
    [decision],
  );
  assert.deepEqual(
    find('pending').map((n) => n.status),
    ['open'],
  );
  const old = find('history');
  assert.deepEqual(
    old.map((n) => n.status),
    ['superseded'],
  );
  assert.deepEqual(old[0].replacedBy, [decision]);
  assert.deepEqual(snapshot(root), before);
  assert.equal(git(root, 'status', '--porcelain'), '');
  assert.equal(git(root, 'rev-parse', 'HEAD').trim(), head);
  console.log(
    '  knowledge · nested binding, history rewrite, full review and scope separation passed',
  );
}
