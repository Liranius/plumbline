// Root governance and standalone examples have different owners and installation boundaries.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
function inspect(path) {
  const result = execFileSync(
    process.execPath,
    ['skills/engineering-standards/scripts/inspect.mjs', path],
    { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  );
  return JSON.parse(result);
}

const { head, layout, evidence, platform, directives, problems, validation } = inspect('.');
const repository = { head, layout, evidence, platform, directives, problems, validation };
const examples = readdirSync(join(root, 'examples'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => 'examples/' + entry.name)
  .sort()
  .map((path) => {
    const sample = inspect(path);
    const suites = sample.e2eSuites.map(
      ({ config, scope, testFileCount, review, ci, nxTargets }) => ({
        config,
        scope,
        testFileCount,
        review,
        ci,
        nxTargets,
      }),
    );
    return {
      path,
      layout: sample.layout,
      suites,
      unmatchedE2E: sample.unmatchedE2E,
      runtimeDependencies: sample.runtimeDependencies,
      problems: sample.problems,
    };
  });
console.log(JSON.stringify({ repository, examples }, null, 2));
