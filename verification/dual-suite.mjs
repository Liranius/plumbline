import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import {
  command,
  git,
  snapshot,
  checkProbe,
  expectListed,
  freePort,
  inject,
  inspectStable,
  withFixture,
  install,
} from './support.mjs';

const example = resolve(import.meta.dirname, '../examples/dual-suite');
const patch = join(import.meta.dirname, 'cover-keyboard.patch');
const suites = [
  {
    config: 'playwright.config.ts',
    spec: 'e2e/smoke.spec.ts',
    title: 'click increments',
    script: 'test:e2e',
  },
  {
    config: 'apps/web/e2e/playwright.config.ts',
    spec: 'apps/web/e2e/keyboard.spec.ts',
    title: 'keyboard increments',
    script: 'test:keyboard',
  },
];
export function inspectTwice(root, fixed) {
  const data = inspectStable(root);
  assert.equal(data.layout, 'workspace');
  assert.deepEqual(data.problems, []);
  assert.deepEqual(data.apps, ['apps/web']);
  assert.equal(data.unmatchedE2E.count, 0);
  assert.equal(data.e2eSuites.length, 3);
  const byConfig = new Map(data.e2eSuites.map((s) => [s.config, s]));
  assert.equal(byConfig.get('docs/example/playwright.config.ts')?.scope, 'auxiliary');
  for (const suite of suites) {
    const actual = byConfig.get(suite.config);
    const gap = suite.script === 'test:keyboard' && !fixed;
    assert.equal(actual.scope, 'project');
    assert.deepEqual(actual.scripts, [suite.script]);
    assert.deepEqual(actual.ci, ['.github/workflows/ci.yml']);
    assert.equal(actual.testFileCount, 1);
    assert.deepEqual(actual.examples, [suite.spec]);
    assert.deepEqual(actual.typescript.configs, gap ? [] : ['tsconfig.json']);
    assert.deepEqual(actual.eslint.configs, gap ? [] : ['eslint.config.mjs']);
    assert.deepEqual(actual.review, gap ? ['typescript', 'eslint', 'forbidOnly'] : []);
  }
  if (fixed) {
    assert.equal(data.evidence.record, 'v1.18');
    assert.equal(data.evidence.records[0].path, 'docs/engineering-governance.md');
  }
  return data;
}

export function applyRepair(root) {
  // An exact reverse match means the entire patch, including the decision, is present.
  const reverse = command(root, 'git', ['apply', '--reverse', '--check', patch], {
    allowFailure: true,
  });
  if (reverse.code === 0) return false;
  git(root, 'apply', '--check', patch);
  git(root, 'apply', patch);
  return true;
}

function exercise(root, suite, fixed) {
  const before = snapshot(root);
  const path = join(root, suite.spec);
  const shouldReject = fixed || suite.script === 'test:e2e';
  const types = ['run', 'type-check'];
  const lint = ['exec', 'eslint', suite.spec];
  const list = ['exec', 'playwright', 'test', '--config', suite.config, '--list'];
  function probe(kind, args) {
    const result = command(root, 'pnpm', args, { allowFailure: true });
    checkProbe(kind, result, suite, shouldReject);
    console.log(
      '  pnpm ' +
        args.join(' ') +
        ' -> ' +
        result.code +
        '  ' +
        kind +
        (shouldReject ? ' rejected' : ' missed as expected'),
    );
  }

  expectListed(command(root, 'pnpm', list).output, suite);
  inject(
    path,
    (text) => text + '\nexport const probe: string = 42;\n',
    () => probe('TS2322', types),
  );
  assert.deepEqual(snapshot(root), before);
  command(root, 'pnpm', types);
  inject(
    path,
    (text) => text.replace("test('", "test.only('"),
    () => {
      probe('playwright/no-focused-test', lint);
      probe('playwright/no-focused-test', ['run', 'lint']);
      probe('forbidOnly', list);
    },
  );
  assert.deepEqual(snapshot(root), before);
  command(root, 'pnpm', lint);
  command(root, 'pnpm', ['run', 'lint']);
  expectListed(command(root, 'pnpm', list).output, suite);
}

async function verifyPhase(root, fixed) {
  const before = snapshot(root);
  console.log(
    fixed ? '\nAFTER · keyboard coverage enabled' : '\nBEFORE · keyboard coverage incomplete',
  );
  command(root, 'pnpm', ['run', 'type-check']);
  command(root, 'pnpm', ['run', 'lint']);
  for (const suite of suites) {
    console.log(suite.spec);
    exercise(root, suite, fixed);
  }
  command(root, 'pnpm', ['run', 'build']);
  for (const suite of suites) {
    const { output } = command(root, 'pnpm', ['run', suite.script], { port: await freePort() });
    assert(
      output.includes(suite.title) && /\b1 passed\b/.test(output),
      'Missing Chromium result\n' + output,
    );
    console.log('  Chromium · ' + suite.title + ' passed');
  }
  assert.deepEqual(snapshot(root), before);
  console.log('  Restored · ' + Object.keys(before).length + ' source file hashes unchanged');
}

// Compose the existing byte-for-byte restoration around each temporary edit.
function withChanges(root, edits, run) {
  const apply = Object.entries(edits).reduceRight(
    (next, [path, edit]) =>
      () =>
        inject(join(root, path), edit, next),
    run,
  );
  apply();
}

function updateScripts(edit) {
  return (text) => {
    const pkg = JSON.parse(text);
    edit(pkg.scripts);
    return JSON.stringify(pkg, null, 2) + '\n';
  };
}

const keyboard = suites[1];
const focus = (s) => s.replace("test('", "test.only('");

function reviewKeyboard(root, ...expected) {
  const report = inspectStable(root);
  const suite = report.e2eSuites.find((s) => s.config === keyboard.config);
  assert.deepEqual(suite.review, expected);
  return suite;
}

function verifyTypeCall(root) {
  const local = { ...keyboard, spec: 'e2e/keyboard.spec.ts' };
  const typeCheck = ['run', 'type-check'];
  const manual = ['--filter', '@counter/web', 'run', 'check:manual'];
  const overrides = {
    'tsconfig.json': (s) => s.replace(', "apps/web/e2e/**/*.ts"', ''),
    'apps/web/package.json': updateScripts((tasks) => {
      tasks['check:manual'] = 'tsc -p e2e/tsconfig.json';
    }),
  };
  const connect = updateScripts((tasks) => {
    tasks['type-check'] += ' && pnpm ' + manual.join(' ');
  });
  const run = (args) => command(root, 'pnpm', args, { allowFailure: true });
  withChanges(root, overrides, () => {
    reviewKeyboard(root, 'typescript');
    command(root, 'pnpm', manual);
    inject(
      join(root, keyboard.spec),
      (s) => s + '\nexport const probe: string = 42;\n',
      () => {
        checkProbe('TS2322', run(typeCheck), keyboard, false);
        checkProbe('TS2322', run(manual), local, true);
        inject(join(root, 'package.json'), connect, () => {
          reviewKeyboard(root);
          checkProbe('TS2322', run(typeCheck), local, true);
        });
      },
    );
    command(root, 'pnpm', manual);
  });
  command(root, 'pnpm', typeCheck);
  console.log('  TypeScript · unused script ignored, reachable script rejected TS2322');
}

function verifyLintOverride(root, severity) {
  const edit = (s) =>
    severity === 'warn'
      ? s.replace("'error'", "'warn'")
      : s.replace(
          '\n];',
          "\n  { files: ['apps/web/e2e/**/*.spec.ts'], rules: { 'playwright/no-focused-test': 'off' } },\n];",
        );
  withChanges(root, { 'eslint.config.mjs': edit, [keyboard.spec]: focus }, () => {
    assert.equal(reviewKeyboard(root, 'eslint').eslint.issues[0].severity, severity);
    for (const args of [
      ['exec', 'eslint', keyboard.spec],
      ['run', 'lint'],
    ]) {
      const { output } = command(root, 'pnpm', args);
      if (severity === 'warn') {
        assert.match(
          output,
          /\/apps\/web\/e2e\/keyboard\.spec\.ts\s+\d+:\d+\s+warning\s+[^\n]*playwright\/no-focused-test/,
        );
      } else assert(!output.includes('playwright/no-focused-test'));
    }
  });
  command(root, 'pnpm', ['run', 'lint']);
  console.log('  ESLint ·', severity, 'reported, direct and root lint allowed test.only');
}

function verifyMixedCalls(root) {
  const list = ['run', keyboard.script, '--list'];
  const explicit = ['exec', 'playwright', 'test', '--config', keyboard.config, '--forbid-only'];
  const guarded = [...explicit, '--list'];
  const edits = {
    [keyboard.config]: (s) => s.replace('Boolean(process.env.CI)', 'false'),
    '.github/workflows/ci.yml': (s) => s + '      - run: pnpm ' + explicit.join(' ') + '\n',
  };
  withChanges(root, edits, () => {
    const calls = reviewKeyboard(root, 'forbidOnly').ciRuns;
    assert.deepEqual(
      calls.map((call) => call.protection),
      ['missing', 'cli'],
    );
    expectListed(command(root, 'pnpm', guarded).output, keyboard);
    inject(join(root, keyboard.spec), focus, () => {
      expectListed(command(root, 'pnpm', list).output, keyboard);
      const result = command(root, 'pnpm', guarded, { allowFailure: true });
      checkProbe('--forbid-only', result, keyboard, true);
    });
    expectListed(command(root, 'pnpm', guarded).output, keyboard);
  });
  expectListed(command(root, 'pnpm', list).output, keyboard);
  console.log('  CI · protected and unprotected calls distinguished, all variants restored');
}

function verifyBoundaries(root) {
  const before = snapshot(root);
  for (const probe of [
    verifyTypeCall,
    (r) => verifyLintOverride(r, 'warn'),
    (r) => verifyLintOverride(r, 'off'),
    verifyMixedCalls,
  ]) {
    probe(root);
    assert.deepEqual(snapshot(root), before);
  }
  reviewKeyboard(root);
}

async function main() {
  const { values } = parseArgs({
    options: {
      offline: { type: 'boolean' },
      'install-browser': { type: 'boolean' },
      keep: { type: 'boolean' },
    },
  });
  assert(
    !(values.offline && values['install-browser']),
    'Choose either --offline or --install-browser',
  );
  await withFixture(example, values.keep, async (root, source) => {
    inspectTwice(root, false);
    console.log('Read-only inspection · 2 project suites, 1 auxiliary, 3 keyboard gaps');
    install(root, values);
    assert.deepEqual(snapshot(root), source);
    await verifyPhase(root, false);
    assert(applyRepair(root));
    const repaired = snapshot(root);
    assert(!applyRepair(root));
    assert.deepEqual(snapshot(root), repaired);
    inspectTwice(root, true);
    console.log('Repair · decision recorded, no repeat edits, 0 project suite gaps');
    verifyBoundaries(root);
    await verifyPhase(root, true);
  });
  console.log('\nPASS · both controls, both browser suites and source recovery verified');
}

if (import.meta.main) await main();
