import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';

import { dependencyChanges } from '../skills/engineering-standards/scripts/adoption.mjs';
import { adaptExample } from './existing.mjs';
import { git, inspectStable, snapshot, withFixture } from './support.mjs';

const read = (root, path) => readFileSync(join(root, path), 'utf8');
const fixture = (layout, run) =>
  withFixture(resolve(import.meta.dirname, '../examples/existing-' + layout), false, run);

function put(root, path, body) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof body === 'string' ? body : JSON.stringify(body));
}

for (const layout of ['single', 'nx']) {
  test(layout + ' preserves binding, history and local work during both manifest passes', () =>
    fixture(layout, (root) => {
      put(root, 'draft.md', 'not committed');
      const files = snapshot(root);
      const report = inspectStable(root);
      assert.equal(git(root, 'remote'), '');
      assert.equal(report.layout, layout);
      assert.equal(report.evidence.records.length, 1);
      assert.equal(report.evidence.knowledge.status, 'preserve');
      assert.deepEqual(
        dependencyChanges(report).map((change) => change.name),
        layout === 'nx' ? ['pinia', 'vue', 'vue-router'] : ['vue'],
      );
      assert(adaptExample(root, layout, report));
      const first = snapshot(root);
      const after = inspectStable(root);
      assert.deepEqual(after.evidence.knowledge, report.evidence.knowledge);
      assert.deepEqual(after.runtimeDependencies[0].missing, []);
      assert(!adaptExample(root, layout, after));
      assert.deepEqual(snapshot(root), first);
      for (const path of ['draft.md', '.codex/basic-memory.json', 'pnpm-workspace.yaml'])
        assert.equal(first[path], files[path]);
      assert(
        read(root, 'docs/engineering-governance.md').endsWith(
          'Engineering standards v1.14 used a different setup.\n',
        ),
      );
    }),
  );
}

for (const [layout, example] of Object.entries({
  single: 'existing-single',
  workspace: 'dual-suite',
  nx: 'existing-nx',
})) {
  test(layout + ' builds the right application from every standalone browser entry', () =>
    withFixture(resolve(import.meta.dirname, '../examples', example), false, (root) => {
      const scripts = () => JSON.parse(read(root, 'package.json')).scripts;
      const before = scripts();
      const target = () => JSON.parse(read(root, 'apps/web-e2e/project.json')).targets.e2e;
      const originalTarget = layout === 'nx' && target();
      adaptExample(root, layout, inspectStable(root));
      if (layout === 'nx') {
        assert.equal(scripts()['test:e2e'], before['test:e2e']);
        assert.deepEqual(target(), {
          ...originalTarget,
          dependsOn: [{ projects: ['@reader/web'], target: 'build' }],
        });
      } else {
        const tasks = layout === 'workspace' ? ['test:e2e', 'test:keyboard'] : ['test:e2e'];
        for (const task of tasks)
          assert.equal(scripts()[task], 'pnpm run build && ' + before[task]);
      }
      const first = snapshot(root);
      adaptExample(root, layout, inspectStable(root));
      assert.deepEqual(snapshot(root), first);
    }),
  );
}

test('adding the web build preserves existing dependencies of a standalone Nx suite', () =>
  fixture('nx', (root) => {
    const path = 'apps/web-e2e/project.json';
    const project = JSON.parse(read(root, path));
    project.targets.e2e.dependsOn = ['prepare'];
    put(root, path, project);
    adaptExample(root, 'nx', inspectStable(root));
    assert.deepEqual(JSON.parse(read(root, path)).targets.e2e.dependsOn, [
      'prepare',
      { projects: ['@reader/web'], target: 'build' },
    ]);
  }));

test('the workspace adapter refuses an unknown runner before changing any suite', () =>
  withFixture(resolve(import.meta.dirname, '../examples/dual-suite'), false, (root) => {
    const pkg = JSON.parse(read(root, 'package.json'));
    pkg.scripts['test:keyboard'] = 'custom-browser-runner';
    put(root, 'package.json', pkg);
    const before = snapshot(root);
    const report = inspectStable(root);
    assert.throws(() => adaptExample(root, 'workspace', report), /Review.*test:keyboard/);
    assert.deepEqual(snapshot(root), before);
  }));

test('CI reaches a standalone Nx target without changing pnpm membership or claiming docs', () =>
  fixture('nx', (root) => {
    const report = inspectStable(root);
    assert.deepEqual(report.apps, ['apps/web']);
    assert.deepEqual(
      report.members.filter((m) => m.kind === 'member').map((m) => m.path),
      ['apps/api', 'apps/web'],
    );
    const [web, docs] = report.e2eSuites;
    assert.equal(web.scope, 'project');
    assert.deepEqual(web.ci, ['.github/workflows/ci.yml']);
    assert.deepEqual(web.ciRuns, [
      {
        file: '.github/workflows/ci.yml',
        line: 20,
        script: 'nx run @reader/web-e2e:e2e',
        protection: 'missing',
      },
    ]);
    assert.deepEqual(web.review, ['forbidOnly']);
    assert.equal(web.nxTargets.length, 1);
    assert.equal(web.nxTargets[0].source, 'apps/web-e2e/project.json');
    assert.equal(docs.scope, 'auxiliary');
    assert.deepEqual(docs.ci, []);
    put(root, '.github/workflows/ci.yml', 'steps:\n  # - run: nx run @reader/web-e2e:e2e\n');
    const noCi = inspectStable(root).e2eSuites[0];
    assert.deepEqual(noCi.ci, []);
    assert(noCi.review.includes('ci'));
  }));

test('Nx aliases follow package targets and explicit config paths, ignoring unrelated names', () =>
  fixture('nx', (root) => {
    put(root, '.github/workflows/ci.yml', 'steps:\n  - run: pnpm run test:e2e\n');
    put(root, 'apps/web-e2e/project.json', { name: '@reader/web-e2e', targets: {} });
    put(root, 'apps/web-e2e/package.json', {
      name: '@reader/web-e2e',
      nx: {
        targets: {
          e2e: {
            executor: '@nx/playwright:playwright',
            options: { config: 'apps/web-e2e/playwright.config.mts' },
          },
        },
      },
    });
    const [suite] = inspectStable(root).e2eSuites;
    assert.equal(suite.scope, 'project');
    assert.equal(suite.nxTargets[0].source, 'apps/web-e2e/package.json');
    assert.deepEqual(suite.ci, ['.github/workflows/ci.yml']);
    assert.deepEqual(suite.scripts, ['test:e2e']);
  }));

test('plugin-supplied cwd is marked for review and unresolved calls do not fabricate CI coverage', () =>
  fixture('nx', (root) => {
    put(root, 'nx.json', {
      plugins: [{ plugin: '@nx/playwright/plugin', options: { targetName: 'e2e' } }],
    });
    put(root, 'apps/web-e2e/project.json', {
      name: '@reader/web-e2e',
      targets: { e2e: { options: { command: 'playwright test --project=chromium' } } },
    });
    const inferred = inspectStable(root);
    assert.equal(inferred.e2eSuites[0].scope, 'project');
    assert(inferred.e2eSuites[0].review.includes('nxTarget'));
    assert(inferred.nxReview.some((entry) => entry.reason === 'inferred-cwd'));
    put(root, 'apps/web-e2e/project.json', { name: '@reader/web-e2e' });
    const unresolved = inspectStable(root);
    assert.equal(unresolved.e2eSuites[0].scope, 'unresolved');
    assert(unresolved.nxReview.some((entry) => entry.reason === 'inferred-target'));
    assert.deepEqual(unresolved.e2eSuites[0].ci, []);
    put(root, '.github/workflows/ci.yml', 'steps:\n  - run: pnpm exec nx run $PROJECT:e2e\n');
    assert(inspectStable(root).nxReview.some((entry) => entry.reason === 'dynamic-target'));
  }));

test('scan only runtime package imports owned by the app, including SFC scripts and subpaths', () =>
  fixture('nx', (root) => {
    put(
      root,
      'apps/web/src/feature.vue',
      [
        '<template>import "template-text"</template>',
        '<script setup lang="ts">',
        'import type { Shape } from "shapes";',
        'import { type Model } from "type-only";',
        'import { type Id, update } from "@org/state/core";',
        'export { pick } from "tiny/lib";',
        'import "@/local"; import "./relative"; import "node:path";',
        'const lazy = import("lazy/feature");',
        '// import "comment";',
        `const example = "import 'string'";`,
        '</script>',
      ].join('\n'),
    );
    put(root, 'apps/web/src/feature.spec.ts', 'import "vitest";');
    put(root, 'apps/web/src/__tests__/demo.ts', 'import "test-utils";');
    put(root, 'apps/api/src/main.ts', 'import "backend";');
    const data = inspectStable(root);
    const deps = data.runtimeDependencies[0];
    assert.deepEqual(
      new Set(deps.missing),
      new Set(['vue', 'vue-router', 'pinia', '@org/state', 'tiny', 'lazy']),
    );
    assert.deepEqual(deps.imports.find((item) => item.name === '@org/state').files, [
      'apps/web/src/feature.vue',
    ]);
    assert.throws(() => dependencyChanges(data), /Review dependency version/);
  }));

test('an unapproved identity change against HEAD blocks the fixture repair without overwriting work', () =>
  fixture('single', (root) => {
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
      'test: original',
    );
    const path = '.codex/basic-memory.json';
    put(root, path, {
      basicMemory: {
        primaryProject: 'daybook',
        repository: 'local/renamed',
        other: 'do-not-print',
      },
    });
    const data = inspectStable(root);
    assert.equal(data.evidence.knowledge.status, 'conflict');
    assert.equal(data.evidence.knowledge.previous.repository, 'sample-org/notes');
    assert(!JSON.stringify(data).includes('do-not-print'));
    const before = snapshot(root);
    assert.throws(() => adaptExample(root, 'single', data), /knowledge binding/);
    assert.deepEqual(snapshot(root), before);
    put(root, path, { basicMemory: { primaryProject: 'partial' } });
    assert.equal(inspectStable(root).evidence.knowledge.status, 'review');
  }));

test('conflicting current standards stop adoption without changing the files', () =>
  fixture('single', (root) => {
    put(root, 'CONTRIBUTING.md', '# Engineering standards v1.17\n');
    const before = snapshot(root);
    const data = inspectStable(root);
    assert(data.evidence.recordConflict);
    assert.throws(() => adaptExample(root, 'single', data), /governance records/);
    assert.deepEqual(snapshot(root), before);
  }));

test('conflicting target declarations never silently choose a command or CI path', () =>
  fixture('nx', (root) => {
    put(root, 'apps/web-e2e/package.json', {
      name: '@reader/web-e2e',
      nx: { targets: { e2e: { command: 'playwright test -c docs/demo/playwright.config.ts' } } },
    });
    const report = inspectStable(root);
    assert(report.nxReview.some((issue) => issue.reason === 'ambiguous-target'));
    assert(report.e2eSuites.every((suite) => !suite.ci.length));
    assert.equal(report.e2eSuites[0].scope, 'unresolved');
    assert.equal(report.e2eSuites[1].scope, 'auxiliary');
  }));

test('install settings distinguish explicit opt-out from a missing flag or a comment', () =>
  fixture('single', (root) => {
    put(root, 'pnpm-workspace.yaml', 'engineStrict: false\n');
    put(
      root,
      '.github/workflows/ci.yml',
      'steps:\n  - run: pnpm install --no-frozen-lockfile\n  - run: pnpm install # --frozen-lockfile\n  - run: pnpm install --frozen-lockfile\n',
    );
    put(root, 'lefthook.yml', 'pre-commit:\n  jobs: []\n');
    const report = inspectStable(root);
    assert.equal(report.evidence.engineStrict, false);
    assert.deepEqual(
      report.evidence.installs.map((step) => step.frozen),
      [false, null, true],
    );
    assert(!report.evidence.commitMsg);
    for (const hint of ['engineStrict', 'commit-msg', '关闭冻结安装'])
      assert(report.hints.some((message) => message.includes(hint)));
  }));
