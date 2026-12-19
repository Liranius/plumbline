import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { command, git, snapshot, withFixture } from './support.mjs';

const tools = resolve(import.meta.dirname, '../skills/engineering-standards/scripts');
const fixture = (run) =>
  withFixture(resolve(import.meta.dirname, '../examples/existing-nx'), false, run);
const inspect = (root, opts = ['--compact'], env) =>
  JSON.parse(
    command(root, process.execPath, [join(tools, 'inspect.mjs'), root, ...opts], { env }).stdout,
  );

test('compact inspection preserves Nx boundaries, local candidates, warnings and the staged index', () =>
  fixture((root) => {
    const before = snapshot(root);
    const index = git(root, 'ls-files', '--stage');
    const full = inspect(root, []);
    const brief = inspect(root);
    assert.deepEqual(brief, inspect(root));
    assert.equal(brief.gitState.status, 'unborn');
    assert.deepEqual(brief.members.toSorted(), ['.', 'apps/api', 'apps/web']);
    assert.deepEqual(
      brief.candidates.dependencies.map((d) => d.name),
      ['pinia', 'vue', 'vue-router'],
    );
    assert.deepEqual(brief.records, full.evidence.records);
    assert.deepEqual(brief.knowledge, full.evidence.knowledge);
    assert.deepEqual(brief.e2eSuites[0].nxTargets, full.e2eSuites[0].nxTargets);
    assert.deepEqual(brief.e2eSuites[0].review, ['forbidOnly']);
    assert.equal(brief.e2eSuites[1].scope, full.e2eSuites[1].scope);
    assert.deepEqual(brief.unmatchedE2E, full.unmatchedE2E);
    assert.deepEqual(brief.problems, []);
    assert.equal(brief.gitState.changedCount, Object.keys(before).length);
    assert.equal(inspect(join(root, 'apps/web')).gitState.status, 'subdirectory');
    assert(JSON.stringify(brief).length < JSON.stringify(full).length);
    assert.deepEqual(snapshot(root), before);
    assert.equal(git(root, 'ls-files', '--stage'), index);
  }));

test('a failed Git process cannot silently become an absent checkout or an adoption proposal', () =>
  fixture((root) => {
    const unavailable = inspect(root, ['--compact'], { PATH: join(root, 'missing') });
    assert.equal(unavailable.gitState.status, 'blocked');
    assert.equal(unavailable.gitState.failures[0].operation, 'root');
    assert.match(unavailable.problems.join(' '), /Git root/);
    assert.equal(unavailable.gitState.untrackedCount, null);
    assert(!unavailable.candidates.dependencies);
    assert.match(unavailable.candidates.review, /Incomplete inspection/);
    git(
      root,
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      'test: seed',
    );
    assert.equal(inspect(root).gitState.status, 'ready');
    writeFileSync(
      join(root, '.codex/basic-memory.json'),
      '{"basicMemory":{"primaryProject":"other","repository":"other/app"}}',
    );
    const conflict = inspect(root);
    assert.equal(conflict.knowledge.status, 'conflict');
    assert.match(conflict.candidates.review, /knowledge binding/);
    assert(!conflict.candidates.dependencies);
  }));

test('a version conflict prevents partial proposals even if other imports have local versions', () =>
  fixture((root) => {
    const file = join(root, 'apps/web/package.json');
    const pkg = JSON.parse(readFileSync(file, 'utf8'));
    pkg.devDependencies.vue = '0.0.0';
    writeFileSync(file, JSON.stringify(pkg));
    const before = snapshot(root);
    const brief = inspect(root);
    assert.match(brief.candidates.review, /apps\/web \/ vue/);
    assert(!brief.candidates.dependencies);
    assert.deepEqual(snapshot(root), before);
  }));

test('inspection reports omitted paths and refuses candidates when a manifest cannot be read', () =>
  fixture((root) => {
    for (let i = 0; i < 36; i++) {
      const dir = join(root, 'local-' + i);
      mkdirSync(dir);
      writeFileSync(join(dir, 'AGENTS.md'), 'fixture');
    }
    const full = inspect(root, []);
    assert.equal(full.untracked.length, 30);
    const brief = inspect(root);
    assert.equal(brief.gitState.untrackedCount, 36);
    assert.equal(brief.directives.length + brief.omitted.directives, full.directives.length);
    assert(brief.omitted.directives > 0);
    writeFileSync(join(root, 'apps/api/package.json'), '{');
    const broken = inspect(root);
    assert.match(broken.problems.join(' '), /apps\/api\/package.json/);
    assert(!broken.candidates.dependencies);
  }));
