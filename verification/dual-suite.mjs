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
    await verifyPhase(root, true);
  });
  console.log('\nPASS · both controls, both browser suites and source recovery verified');
}

if (import.meta.main) await main();
