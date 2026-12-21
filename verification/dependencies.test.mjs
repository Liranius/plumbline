import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { checkAudit, checkOverrides } from './dependencies.mjs';

const metadata = {
  totalDependencies: 2,
  devDependencies: 1,
  vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0 },
};
const clean = { metadata, advisories: {} };
const result = (data, code = 0) => ({ code, stdout: JSON.stringify(data), output: 'test' });

test('the online audit rejects user paths and fix flags before querying the registry', () => {
  for (const arg of ['.', '--fix']) {
    const run = spawnSync(process.execPath, [join(import.meta.dirname, 'dependencies.mjs'), arg], {
      encoding: 'utf8',
      timeout: 10000,
    });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /Unexpected argument|Unknown option/);
    assert.equal(run.stdout, '');
  }
});

test('a failed or incomplete registry response cannot pass as a clean audit', () => {
  assert.equal(checkAudit(result(clean)), 2);
  for (const bad of [
    result(clean, 1),
    { code: 0, stdout: '', output: 'timeout' },
    result({ error: 'unavailable' }),
    result({ metadata }),
    result({ ...clean, metadata: { ...metadata, devDependencies: 0 } }),
    result({ ...clean, metadata: { ...metadata, totalDependencies: 0 } }),
    result({ ...clean, metadata: { ...metadata, vulnerabilities: { critical: 0 } } }),
    result({
      ...clean,
      metadata: { ...metadata, vulnerabilities: { ...metadata.vulnerabilities, low: 1 } },
    }),
  ])
    assert.throws(() => checkAudit(bad));
});

test('even a zero exit code cannot hide a development dependency advisory', () => {
  const issue = {
    module_name: 'minimatch',
    severity: 'low',
    findings: [{ paths: ['.>nx>minimatch'] }],
  };
  assert.throws(
    () => checkAudit(result({ metadata, advisories: { 1: issue } })),
    /low minimatch .*nx>minimatch/,
  );
});

test('an override must match the declared parent and every peer variant in the project lock', () => {
  const overrides = { 'nx@24.1.1>minimatch': '11.0.13' };
  const parent = { dependencies: { minimatch: '11.0.13' } };
  const workspace = JSON.stringify({ overrides });
  const check = (snapshots, policy = overrides) =>
    checkOverrides(
      workspace,
      JSON.stringify({
        importers: { '.': { devDependencies: { nx: {} } } },
        overrides: policy,
        snapshots,
      }),
    );
  check({ 'nx@24.1.1(typescript@6.0.3)': parent });
  assert.throws(() => check({}, {}), /declarations differ/);
  assert.throws(() => check({ 'nx@24.1.10': parent }), /Unused override/);
  assert.throws(() => check({ 'nx@24.1.1': {} }), /Unmatched override/);
  assert.throws(
    () =>
      check({
        'nx@24.1.1': parent,
        'nx@24.1.1(typescript@6.0.3)': { dependencies: { minimatch: '11.0.8' } },
      }),
    /Unmatched override/,
  );
});

// Guard the reviewed baselines offline. Live advisory coverage comes from test:dependencies.
test('repository and example locks preserve the reviewed dependency fixes', () => {
  for (const prefix of [
    '',
    'examples/dual-suite/',
    'examples/existing-single/',
    'examples/existing-nx/',
  ]) {
    const read = (path) => readFileSync(new URL('../' + prefix + path, import.meta.url), 'utf8');
    const lock = checkOverrides(read('pnpm-workspace.yaml'), read('pnpm-lock.yaml'));
    const keys = Object.keys(lock.packages);
    assert(keys.includes('eslint@10.15.0'));
    assert(keys.some((k) => k.startsWith('minimatch@')));
    for (const key of keys) {
      assert.doesNotMatch(key, /^minimatch@(?:[789]\.|10\.|11\.0\.\d$)|^semver@7\.8\.5$/);
    }
    if (!prefix) continue;
    const app = prefix === 'examples/existing-single/' ? '.' : 'apps/web';
    assert.equal(JSON.parse(read(app + '/package.json')).devDependencies.vite, '8.3.8');
    assert.equal(lock.importers[app].devDependencies.vite.specifier, '8.3.8');
    assert.deepEqual(
      keys.filter((k) => k.startsWith('vite@')),
      ['vite@8.3.8'],
    );
    assert(keys.includes('@typescript-eslint/parser@8.73.0'));
    if (prefix === 'examples/existing-nx/') {
      assert.equal(lock.overrides['nx@24.1.1>minimatch'], '11.0.13');
      const nx = Object.keys(lock.snapshots).find((key) => /^nx@24\.1\.1(?:\(|$)/.test(key));
      assert.equal(lock.snapshots[nx].dependencies.minimatch, '11.0.13');
      assert.equal(lock.snapshots[nx].dependencies.semver, '7.8.6');
    }
  }
});
