// Online maintenance check. No user project paths, package scripts or automatic fixes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { load, loadAll } from 'js-yaml';

import { layouts, withInstalledSkills } from './new-projects.mjs';
import { command, withFixture } from './support.mjs';

const repo = resolve(import.meta.dirname, '..');
const examples = ['dual-suite', 'existing-single', 'existing-nx'];

// pnpm can retain unused overrides in a clean audit. Check each exact parent
// against the project document, including all snapshots with peer suffixes.
export function checkOverrides(workspace, lockfile) {
  const declared = load(workspace).overrides ?? {};
  const lock = loadAll(lockfile).find((doc) => doc?.importers?.['.']?.devDependencies);
  assert(lock, 'Missing project lock');
  assert.deepEqual(lock.overrides ?? {}, declared, 'Override declarations differ from the lock');
  for (const [selector, version] of Object.entries(declared)) {
    const match = /^([^>]+@\d+\.\d+\.\d+)>([^>]+)$/.exec(selector);
    assert(match, 'Expected a version-scoped parent: ' + selector);
    const [, parent, child] = match;
    const parents = Object.keys(lock.snapshots).filter(
      (id) => id === parent || id.startsWith(parent + '('),
    );
    assert(parents.length, 'Unused override: ' + selector);
    for (const id of parents)
      assert.equal(
        lock.snapshots[id].dependencies?.[child],
        version,
        'Unmatched override: ' + id + '>' + child,
      );
  }
  return lock;
}

export function checkAudit({ code, stdout, output }) {
  let report;
  try {
    report = JSON.parse(stdout);
  } catch {
    throw Error('No valid pnpm audit report: ' + output.slice(-500));
  }
  const { metadata, advisories } = report ?? {};
  assert(
    !report?.error &&
      Number.isInteger(metadata?.totalDependencies) &&
      metadata.totalDependencies > 0 &&
      Number.isInteger(metadata.devDependencies) &&
      metadata.devDependencies > 0 &&
      advisories &&
      typeof advisories === 'object' &&
      !Array.isArray(advisories),
    'Incomplete audit or missing development dependencies: ' + output.slice(-500),
  );
  const issues = Object.values(advisories);
  if (issues.length)
    throw Error(
      issues
        .map((a) => [a.severity, a.module_name, a.url, a.findings?.[0]?.paths?.[0]].join(' '))
        .join('\n'),
    );
  assert.deepEqual(metadata.vulnerabilities, {
    info: 0,
    low: 0,
    moderate: 0,
    high: 0,
    critical: 0,
  });
  assert.equal(code, 0, 'Audit failed: ' + output.slice(-500));
  return metadata.totalDependencies;
}

function audit(root, label) {
  const path = join(root, 'pnpm-lock.yaml');
  const lock = readFileSync(path);
  checkOverrides(readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8'), lock.toString('utf8'));
  const count = checkAudit(command(root, 'pnpm', ['audit', '--json'], { allowFailure: true }));
  assert(readFileSync(path).equals(lock), 'Audit changed the lockfile');
  const hash = createHash('sha256').update(lock).digest('hex').slice(0, 12);
  console.log('PASS', label, '· lock', hash, '· dependencies', count, '· no advisories');
}

async function main() {
  parseArgs({ options: {} });
  const failures = [];
  async function check(label, run) {
    try {
      await run();
    } catch (error) {
      failures.push(label);
      console.error(label, error.message);
    }
  }
  await check('root', () => audit(repo, 'root'));
  for (const name of examples)
    await check(name, () =>
      withFixture(join(repo, 'examples', name), false, (dir) => audit(dir, name)),
    );
  await withInstalledSkills(false, async (folder, tools) => {
    for (const layout of layouts) {
      const label = 'generated-' + layout;
      await check(label, () => {
        const dir = join(folder, label);
        command(folder, process.execPath, [
          join(tools, 'scaffold.mjs'),
          dir,
          '--layout',
          layout,
          '--name',
          'reader-' + layout,
        ]);
        command(dir, 'pnpm', [
          'install',
          '--lockfile-only',
          '--ignore-scripts',
          '--no-frozen-lockfile',
        ]);
        audit(dir, label);
      });
    }
  });
  if (failures.length) throw Error('Dependency checks failed: ' + failures.join(', '));
}

if (import.meta.main) await main();
