import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';

import { applyRepair, inspectTwice } from './dual-suite.mjs';
import { checkProbe, inject, snapshot } from './support.mjs';

const sample = resolve(import.meta.dirname, '../examples/dual-suite');
const inspector = resolve(
  import.meta.dirname,
  '../skills/engineering-standards/scripts/inspect.mjs',
);
const keyboard = { spec: 'apps/web/e2e/keyboard.spec.ts', title: 'keyboard increments' };

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'plumbline test '));
  t.after(() => rmSync(root, { recursive: true, maxRetries: 3 }));
  cpSync(sample, root, {
    recursive: true,
    filter: (p) => !/[/\\](node_modules|dist|test-results|playwright-report|\.git)$/.test(p),
  });
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: root });
  return root;
}

function inspect(root, ...args) {
  return execFileSync(process.execPath, [inspector, root, ...args], {
    encoding: 'utf8',
    cwd: root,
  });
}

test('an explicit nested workspace stays inside its directory in both languages and JSON', () => {
  const before = snapshot(sample);
  const report = JSON.parse(inspect(sample));
  assert.deepEqual(report.apps, ['apps/web']);
  assert.equal(report.e2eSuites.length, 3);
  for (const lang of ['en', 'zh']) {
    const text = inspect(sample, '--summary', lang);
    assert(text.includes('typescript, eslint, forbidOnly'));
    assert(text.includes('docs/example/playwright.config.ts'));
    assert(text.includes(lang === 'en' ? 'no project commands run' : '未执行项目命令'));
  }
  assert.deepEqual(snapshot(sample), before);
});

test('the repair covers only the keyboard suite and records its sources once', (t) => {
  const root = fixture(t);
  writeFileSync(join(root, 'draft.md'), 'keep me\n');
  const before = snapshot(root);
  const original = inspectTwice(root, false);
  assert.deepEqual(original.evidence.records, []);
  assert(applyRepair(root));
  const repaired = snapshot(root);
  assert.deepEqual(
    Object.keys(repaired)
      .filter((p) => before[p] !== repaired[p])
      .sort(),
    [
      'apps/web/e2e/playwright.config.ts',
      'docs/engineering-governance.md',
      'eslint.config.mjs',
      'tsconfig.json',
    ],
  );
  assert(!applyRepair(root));
  assert.deepEqual(snapshot(root), repaired);
  const fixed = inspectTwice(root, true);
  assert.deepEqual(
    fixed.e2eSuites.filter((s) => s.scope === 'auxiliary'),
    original.e2eSuites.filter((s) => s.scope === 'auxiliary'),
  );
  const note = readFileSync(join(root, 'docs/engineering-governance.md'), 'utf8');
  for (const source of ['apps/web/e2e/playwright.config.ts', 'eslint.config.mjs', 'tsconfig.json'])
    assert(note.includes('../' + source));
});

test('a partial or conflicting edit stops patching without touching the remaining files', (t) => {
  const root = fixture(t);
  writeFileSync(join(root, 'eslint.config.mjs'), 'export default [];\n');
  const before = snapshot(root);
  assert.throws(() => applyRepair(root), /apply/);
  assert.deepEqual(snapshot(root), before);
});

test('dynamic settings are unresolved, never executed, and orphan specs remain visible', (t) => {
  const root = fixture(t);
  writeFileSync(
    join(root, 'apps/web/e2e/playwright.config.ts'),
    "require('node:fs').writeFileSync('unexpected', 'ran');\n" +
      'export default {testDir: process.env.DIR, forbidOnly: flag /* forbidOnly: true */};\n',
  );
  writeFileSync(join(root, '.env'), 'PRIVATE_VALUE=not-for-output');
  const output = inspect(root);
  assert(!output.includes('not-for-output'));
  assert(!existsSync(join(root, 'unexpected')));
  const data = JSON.parse(output);
  const suite = data.e2eSuites.find((s) => s.config.startsWith('apps/web/'));
  assert(suite.review.includes('testDir'));
  assert(suite.review.includes('forbidOnly'));
  assert.deepEqual(data.unmatchedE2E.examples, [keyboard.spec]);
});

test('commented CI calls and a local-only tsconfig do not establish coverage', (t) => {
  const root = fixture(t);
  writeFileSync(
    join(root, '.github/workflows/ci.yml'),
    'steps:\n  - run: pnpm run test:e2e\n  # - run: pnpm run test:keyboard\n',
  );
  const data = JSON.parse(inspect(root));
  const suite = data.e2eSuites.find((s) => s.config.startsWith('apps/web/'));
  assert.deepEqual(suite.ci, []);
  assert.deepEqual(suite.typescript.unmatched, [keyboard.spec]);
  assert.deepEqual(suite.eslint.unmatched, [keyboard.spec]);
});

function keyboardSuite(root) {
  return JSON.parse(inspect(root)).e2eSuites.find((s) => s.examples.includes(keyboard.spec));
}

function scripts(root, file, changes) {
  const path = join(root, file);
  const manifest = JSON.parse(readFileSync(path, 'utf8'));
  Object.assign(manifest.scripts, changes);
  writeFileSync(path, JSON.stringify(manifest));
}

test('only reachable type commands cover a suite, including filtered aliases and CI', (t) => {
  const root = fixture(t);
  const manual = 'pnpm --filter @counter/web run check:manual';
  scripts(root, 'apps/web/package.json', { 'check:manual': 'tsc -p e2e/tsconfig.json' });
  scripts(root, 'package.json', { manual, cycle: 'pnpm run cycle', build: manual });
  writeFileSync(join(root, '.github/workflows/ci.yml'), 'steps:\n  - run: pnpm run type-check\n');
  assert.deepEqual(keyboardSuite(root).typescript.unmatched, [keyboard.spec]);
  scripts(root, 'package.json', { 'type-check': 'pnpm run cycle && pnpm run manual' });
  assert.deepEqual(keyboardSuite(root).typescript.configs, ['apps/web/e2e/tsconfig.json']);
  scripts(root, 'package.json', { 'type-check': 'tsc -p tsconfig.json' });
  assert(keyboardSuite(root).review.includes('typescript'));
  scripts(root, 'package.json', { 'type-check': 'tsc --showConfig -p apps/web/e2e/tsconfig.json' });
  assert(keyboardSuite(root).review.includes('typescript'));
  writeFileSync(join(root, '.github/workflows/ci.yml'), 'steps:\n  - run: ' + manual + '\n');
  assert(!keyboardSuite(root).review.includes('typescript'));
});

test('Playwright lint warnings and disabled or computed rules stay in review', (t) => {
  const root = fixture(t);
  applyRepair(root);
  const config = join(root, 'eslint.config.mjs');
  const initial = readFileSync(config, 'utf8');
  for (const [value, severity] of [
    ["'warn'", 'warn'],
    ['[1, {}]', 'warn'],
    ['0', 'off'],
    ["['off']", 'off'],
    ['enabled ? 2 : 0', 'unknown'],
  ]) {
    writeFileSync(config, initial.replace("'error'", value));
    const suite = keyboardSuite(root);
    assert.deepEqual(suite.review, ['eslint'], value);
    assert.equal(suite.eslint.issues[0].severity, severity);
  }
});

test('the last applicable flat config wins per file, including global overrides', (t) => {
  const root = fixture(t);
  applyRepair(root);
  const config = join(root, 'eslint.config.mjs');
  const before = readFileSync(config, 'utf8');
  const append = (s) => writeFileSync(config, before.replace('\n];', '\n' + s + '\n];'));
  const off =
    "{ files: ['apps/web/e2e/**/*.spec.ts'], rules: { 'playwright/no-focused-test': 'off' } },";
  append(off);
  assert.deepEqual(keyboardSuite(root).review, ['eslint']);
  assert.deepEqual(
    JSON.parse(inspect(root)).e2eSuites.find((s) => s.config === 'playwright.config.ts').review,
    [],
  );
  append(off + "{rules: {'playwright/no-focused-test': [2]}},");
  assert.deepEqual(keyboardSuite(root).review, []);
  append("{rules: {'playwright/no-focused-test': 0}},");
  assert.deepEqual(keyboardSuite(root).review, ['eslint']);
  append("{files: otherPaths, rules: {'playwright/no-focused-test': 0}},");
  assert.equal(keyboardSuite(root).eslint.issues[0].severity, 'unknown');
  append("{ignores: ['apps/web/**'], rules: {'playwright/no-focused-test': 0}},");
  assert.deepEqual(keyboardSuite(root).review, []);
});

test('one guarded CI call cannot mask another unguarded call to the same suite', (t) => {
  const root = fixture(t);
  const ci = join(root, '.github/workflows/ci.yml');
  const script = '  - run: pnpm run test:keyboard';
  const flagged =
    '  - run: pnpm exec playwright test --config apps/web/e2e/playwright.config.ts --forbid-only';
  for (const guarded of [flagged, script + ' --forbid-only']) {
    writeFileSync(ci, ['steps:', guarded, script, ''].join('\n'));
    const mixed = keyboardSuite(root);
    assert(mixed.review.includes('forbidOnly'));
    assert.deepEqual(
      mixed.ciRuns.map((r) => [r.line, r.protection]),
      [
        [2, 'cli'],
        [3, 'missing'],
      ],
    );
    writeFileSync(ci, ['steps:', guarded, ''].join('\n'));
    assert(!keyboardSuite(root).review.includes('forbidOnly'));
  }
  writeFileSync(ci, ['steps:', script + ' -- --forbid-only', ''].join('\n'));
  assert(keyboardSuite(root).review.includes('forbidOnly'));
  writeFileSync(ci, ['steps:', script, flagged, ''].join('\n'));
  writeFileSync(join(root, '.github/workflows/extra.yml'), 'steps:\n' + script + '\n');
  const calls = keyboardSuite(root).ciRuns;
  assert.equal(calls.length, 3);
  assert.equal(calls.filter((r) => r.protection === 'missing').length, 2);
  assert.match(inspect(root, '--summary', 'en'), /extra\.yml:2 test:keyboard missing/);
  rmSync(join(root, '.github/workflows/extra.yml'));
  applyRepair(root);
  writeFileSync(ci, ['steps:', script, flagged, ''].join('\n'));
  assert.deepEqual(
    keyboardSuite(root).ciRuns.map((r) => r.protection),
    ['config', 'cli'],
  );
  assert.deepEqual(keyboardSuite(root).review, []);
});

test('conflicting current records have no single adopted version', (t) => {
  const root = fixture(t);
  writeFileSync(join(root, 'README.md'), '# Engineering standards v1.18\n');
  writeFileSync(join(root, 'CONTRIBUTING.md'), '# 工程规范 v1.17\n');
  const data = JSON.parse(inspect(root));
  assert.equal(data.evidence.records.length, 2);
  assert.equal(data.evidence.record, undefined);
});

test('a failed probe restores the exact original bytes', (t) => {
  const root = fixture(t);
  const path = join(root, keyboard.spec);
  const before = snapshot(root);
  assert.throws(
    () =>
      inject(
        path,
        (text) => text.replace('test(', 'test.only('),
        () => {
          assert(readFileSync(path, 'utf8').includes('test.only('));
          throw Error('startup failure');
        },
      ),
    /startup failure/,
  );
  assert.deepEqual(snapshot(root), before);
});

test('wrong file, unrelated failure, missing diagnostics, and empty selection cannot pass', () => {
  const rejected = (kind, output, code = 1) =>
    assert.throws(() => checkProbe(kind, { code, output }, keyboard, true));
  rejected('TS2322', 'e2e/smoke.spec.ts(8,1): error TS2322: incompatible');
  rejected('TS2322', 'apps/web/e2e/keyboard.spec.ts(8,1): error TS2322: incompatible', 0);
  rejected('playwright/no-focused-test', 'eslint: command not found');
  rejected(
    'playwright/no-focused-test',
    '/app/e2e/smoke.spec.ts\n  1:2  error  focused playwright/no-focused-test',
  );
  rejected(
    'playwright/no-focused-test',
    '/app/apps/web/e2e/keyboard.spec.ts\n  1:2  error  another rule\n\n/app/e2e/smoke.spec.ts\n  1:2  error  focused playwright/no-focused-test',
  );
  rejected('forbidOnly', 'Error: forbidOnly in smoke.spec.ts click increments');
  rejected(
    '--forbid-only',
    'Error: .only rejected by forbidOnly in keyboard.spec.ts keyboard increments',
  );
  rejected(
    '--forbid-only',
    'Error: .only rejected by --forbid-only in smoke.spec.ts click increments',
  );
  rejected('forbidOnly', 'Failed to load configuration');
  assert.throws(() =>
    checkProbe('forbidOnly', { code: 0, output: 'Total: 0 tests in 0 files' }, keyboard, false),
  );
});

test('the intended diagnostic and suite must accompany a nonzero exit', () => {
  checkProbe(
    'TS2322',
    { code: 2, output: 'apps/web/e2e/keyboard.spec.ts(8,1): error TS2322: incompatible' },
    keyboard,
    true,
  );
  checkProbe(
    'playwright/no-focused-test',
    {
      code: 1,
      output:
        '/app/apps/web/e2e/keyboard.spec.ts\n  1:2  error  focused playwright/no-focused-test',
    },
    keyboard,
    true,
  );
  checkProbe(
    'forbidOnly',
    {
      code: 1,
      output: 'Error: .only rejected by forbidOnly in keyboard.spec.ts keyboard increments',
    },
    keyboard,
    true,
  );
});

test('the verifier cannot be pointed at a working project', (t) => {
  const root = fixture(t);
  const before = snapshot(root);
  const result = spawnSync(process.execPath, [join(import.meta.dirname, 'dual-suite.mjs'), root], {
    encoding: 'utf8',
    cwd: root,
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL/);
  assert.deepEqual(snapshot(root), before);
});
