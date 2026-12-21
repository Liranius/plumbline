import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

import { load } from 'js-yaml';

import { verifySteps } from '../scripts/ci.mjs';
import { checkKnowledge } from '../skills/basic-memory-setup/assets/vue-baseline/knowledge-review.mjs';

const workflow = load(
  readFileSync(new URL('../.github/workflows/engineering-standards.yml', import.meta.url), 'utf8'),
);

test('inspect each example at its own root without counting local trial copies', () => {
  const root = resolve(import.meta.dirname, '..');
  const report = JSON.parse(
    execFileSync(process.execPath, ['scripts/inspect-repository.mjs'], {
      cwd: root,
      encoding: 'utf8',
    }),
  );
  const { evidence } = report.repository;
  assert.equal(evidence.record, 'v1.18');
  assert.equal(evidence.recordConflict, false);
  assert.equal(evidence.knowledge.primaryProject, 'plumbline');
  assert.equal(evidence.knowledge.status, 'preserve');
  assert(evidence.preCommit && evidence.commitMsg && evidence.reviewAll);
  assert(evidence.engineStrict && evidence.hasLock);
  assert.equal(evidence.devRuntime.onFail, 'error');
  assert.deepEqual(
    evidence.installs.map((install) => install.frozen),
    [true],
  );
  assert.deepEqual(
    report.examples.map(({ path }) => path),
    ['examples/dual-suite', 'examples/existing-nx', 'examples/existing-single'],
  );
  const suites = report.examples.flatMap((sample) => sample.suites);
  assert.equal(suites.filter((s) => s.scope === 'project').length, 4);
  assert.equal(suites.filter((s) => s.scope === 'auxiliary').length, 2);
  assert(report.examples.every((sample) => sample.unmatchedE2E.count === 0));
  assert.deepEqual(report.examples[0].suites.find((s) => s.config.includes('apps/web')).review, [
    'typescript',
    'eslint',
    'forbidOnly',
  ]);
});

test('each page of the repository knowledge index has valid source links', () => {
  let offset = 0;
  do {
    const page = checkKnowledge(import.meta.dirname, { all: true, offset });
    assert(page.complete, JSON.stringify(page.warnings));
    for (const note of page.candidates.items)
      assert.equal(note.missingSourceCount, 0, note.path + ': ' + note.missingSources);
    offset = page.candidates.nextOffset;
  } while (offset !== null);
});
const success = Object.fromEntries(
  workflow.jobs.tests.steps.filter((s) => s.id).map(({ id }) => [id, { outcome: 'success' }]),
);

test('pull requests must check the full commit range, including after a base change', () => {
  assert(workflow.on.pull_request.types.includes('edited'));
  assert.equal(workflow.jobs.tests.if, '${{ !cancelled() }}');
  const steps = workflow.jobs.tests.steps;
  assert.equal(steps[0].if, "needs.snapshot.result != 'success'");
  assert.equal(steps[0].run, 'exit 1');
  assert.equal(steps.find((s) => s.id === 'checkout').with['fetch-depth'], 0);
  assert.equal(steps.at(-1).if, 'always()');
  assert.equal(steps.at(-1).run, 'node scripts/ci.mjs verify');
  verifySteps('pull_request', success);
  for (const outcome of ['failure', 'skipped', 'cancelled']) {
    for (const key of ['install', 'commits', 'checks', 'governance', 'clean']) {
      assert.throws(
        () => verifySteps('pull_request', { ...success, [key]: { outcome } }),
        new RegExp(key),
      );
    }
  }
});

test('live dependency audits and browser checks are required on dispatch', () => {
  const skipped = { outcome: 'skipped' };
  const steps = {
    ...success,
    commits: skipped,
    dependencies: skipped,
    dual: skipped,
    existing: skipped,
    generated: skipped,
  };
  verifySteps('push', steps);
  assert.throws(
    () => verifySteps('workflow_dispatch', steps),
    /dependencies, dual, existing, generated/,
  );
  const audit = workflow.jobs.tests.steps.find((s) => s.id === 'dependencies');
  assert.equal(audit.run, 'pnpm run test:dependencies');
  assert.equal(audit.if, "github.event_name == 'workflow_dispatch'");
  for (const outcome of ['failure', 'skipped', 'cancelled'])
    assert.throws(
      () => verifySteps('workflow_dispatch', { ...success, dependencies: { outcome } }),
      /dependencies/,
    );
  verifySteps('workflow_dispatch', { ...success, commits: skipped });
});
