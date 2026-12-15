// Only exercise the root tools in a disposable checkout with its own Git metadata.
import assert from 'node:assert/strict';
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { hooks, rejected } from './new-projects.mjs';
import { command, git, inject, snapshot } from './support.mjs';

const parent = realpathSync.native(tmpdir());
const root = mkdtempSync(join(parent, 'pl-governance-'));
const run = (bin, args) => command(root, bin, args, { allowFailure: true });
const install = ['install', '--offline', '--frozen-lockfile'];
const sha = (dir = root) => git(dir, 'rev-parse', 'HEAD').trim();
const commit = (subject, dir = root) =>
  git(
    dir,
    '-c',
    'user.name=Trial',
    '-c',
    'user.email=trial@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '--allow-empty',
    '-qm',
    subject,
  );

try {
  for (const path of [
    '.editorconfig',
    '.gitignore',
    '.gitattributes',
    '.node-version',
    '.oxfmtrc.json',
    '.oxlintrc.json',
    'commitlint.config.js',
    'eslint.config.js',
    'lefthook.yml',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'scripts/ci.mjs',
  ]) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    copyFileSync(resolve(import.meta.dirname, '..', path), join(root, path));
  }
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'add', '.');
  commit('test: start an isolated checkout');
  const base = sha();
  const before = snapshot(root);
  // Windows runners can place TEMP on a separate drive with a cold pnpm store.
  command(root, 'pnpm', ['install', '--prefer-offline', '--frozen-lockfile']);
  inject(
    join(root, 'package.json'),
    (s) => s.replace(/"eslint": "[^"]+"/, '"eslint": "0.0.0"'),
    () => rejected(run('pnpm', install), ['ERR_PNPM_OUTDATED_LOCKFILE', 'eslint']),
  );
  inject(
    join(root, 'package.json'),
    (s) => s.replaceAll('>=24.21.0 <25', '>=999.0.0'),
    () => {
      for (const args of [install, ['run', 'ci:format'], ['exec', 'eslint', '--version']])
        rejected(run('pnpm', args), ['ERR_PNPM_BAD_RUNTIME_VERSION', '999.0.0']);
    },
  );
  command(root, 'pnpm', install);
  command(root, 'pnpm', ['exec', 'eslint', '--version']);
  command(root, 'pnpm', ['run', 'ci:format']);
  assert.deepEqual(snapshot(root), before);
  hooks(root, 'mjs');
  const source = join(root, 'src-hook.mjs');
  for (const [fault, rule] of [
    ['const unused = 1;', 'no-unused-vars'],
    ['unknownFunction();', 'no-undef'],
  ]) {
    inject(
      source,
      (text) => text + fault + '\n',
      () => {
        rejected(run('pnpm', ['run', 'ci:lint']), ['src-hook.mjs', rule]);
      },
    );
  }
  command(root, 'pnpm', ['run', 'ci:lint']);

  const commits = (start, allowFailure = false) =>
    command(root, process.execPath, ['scripts/ci.mjs', 'commits'], {
      env: { BASE_SHA: start, HEAD_SHA: sha() },
      allowFailure,
    });
  commits(base);
  // Test both Git formats even when the host's git init defaults to SHA-1.
  for (const format of ['sha1', 'sha256']) {
    const dir = join(root, format);
    mkdirSync(dir);
    git(dir, 'init', '-q', '-b', 'main', '--object-format=' + format);
    commit('test: seed the range', dir);
    const start = sha(dir);
    commit('test: check the range', dir);
    const end = sha(dir);
    const check = (id, allowFailure = false) =>
      command(dir, process.execPath, [join(root, 'scripts/ci.mjs'), 'commits'], {
        env: { BASE_SHA: start, HEAD_SHA: id },
        allowFailure,
      });
    assert(check(end).stdout.includes(end));
    rejected(check(end.slice(0, format === 'sha1' ? 12 : 40), true), [
      'Expected pull request base and head SHAs',
    ]);
  }
  commit('fixup! invalid intermediate commit');
  const invalid = sha();
  commit('test: keep a valid final message');
  rejected(commits(base, true), [invalid, 'type-empty']);
  commits(invalid);
  // A new series with the same base must succeed once the bad commit is absent.
  git(root, 'switch', '-q', '-c', 'corrected', base);
  commit('fix: correct the intermediate message');
  commit('test: keep a valid final message');
  commits(base);

  const example = 'examples/fixture.mjs';
  mkdirSync(join(root, 'examples'));
  const content = 'export const unformatted=42\n';
  writeFileSync(join(root, example), content);
  command(root, 'pnpm', ['run', 'format']);
  git(root, 'add', example);
  command(root, 'pnpm', ['exec', 'lefthook', 'run', 'pre-commit'], { env: { CI: '' } });
  assert.equal(readFileSync(join(root, example), 'utf8'), content);
  assert.equal(git(root, 'show', ':' + example), content);
  console.log('PASS root install, runtime, hooks, commit range and sample isolation');
} finally {
  assert.equal(dirname(root), parent);
  assert(!lstatSync(root).isSymbolicLink() && realpathSync.native(root) === root);
  rmSync(root, { recursive: true, maxRetries: 4 });
}
