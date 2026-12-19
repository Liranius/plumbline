import assert from 'node:assert/strict';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { dependencyChanges } from '../skills/engineering-standards/scripts/adoption.mjs';
import { applyRepair, inspectTwice } from './dual-suite.mjs';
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

const fixtures = {
  single: 'existing-single',
  workspace: 'dual-suite',
  nx: 'existing-nx',
};
const binding = '.codex/basic-memory.json';
const governance = 'docs/engineering-governance.md';
const decision = '## Browser checks and dependency ownership';
const read = (root, name) => readFileSync(join(root, name), 'utf8');

function prepare(root, layout) {
  // Reproduce a local checkout without a remote and with unrelated work in progress.
  if (layout === 'workspace') {
    mkdirSync(join(root, '.codex'), { recursive: true });
    const identity = { basicMemory: { primaryProject: 'counter', repository: 'sample-org/count' } };
    writeFileSync(join(root, binding), JSON.stringify(identity) + '\n');
    git(root, 'add', binding);
  }
  git(
    root,
    '-c',
    'user.name=Plumbline',
    '-c',
    'user.email=trial@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-qm',
    'test: original fixture',
  );
  assert.equal(git(root, 'remote'), '');
  writeFileSync(join(root, 'pending.txt'), 'staged\n');
  git(root, 'add', 'pending.txt');
  appendFileSync(join(root, 'pending.txt'), 'unstaged\n');
  writeFileSync(join(root, 'draft.md'), 'local draft\n');
}

function state(root) {
  return {
    files: snapshot(root),
    index: git(root, 'ls-files', '--stage'),
    status: git(root, '--no-optional-locks', 'status', '--porcelain', '--untracked-files=all'),
    head: git(root, 'rev-parse', 'HEAD'),
  };
}

function changed(a, b) {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((p) => a[p] !== b[p]).sort();
}

function validate(report, layout, fixed) {
  assert.equal(report.layout, layout);
  assert.deepEqual(report.problems, []);
  assert.equal(report.evidence.knowledge.status, 'preserve');
  assert.equal(report.evidence.recordConflict, false);
  const nx = layout === 'nx';
  const web = layout === 'single' ? '.' : 'apps/web';
  assert.deepEqual(report.apps, [web]);
  assert.deepEqual(
    report.runtimeDependencies[0].missing,
    fixed || layout === 'workspace' ? [] : nx ? ['pinia', 'vue', 'vue-router'] : ['vue'],
  );
  if (layout === 'workspace') return;
  const active = report.e2eSuites.filter((suite) => suite.scope === 'project');
  assert.equal(active.length, 1);
  const [suite] = active;
  assert.deepEqual(suite.review, fixed ? [] : ['forbidOnly']);
  assert.deepEqual(suite.ci, ['.github/workflows/ci.yml']);
  assert.equal(suite.testFileCount, 1);
  if (nx) {
    assert.equal(report.members.find((m) => m.path === 'apps/web-e2e').kind, 'other');
    assert.equal(suite.nxTargets[0].project, '@reader/web-e2e');
    assert.equal(suite.nxTargets[0].cwd, 'apps/web-e2e');
    assert.equal(report.e2eSuites.find((s) => s.config.startsWith('docs/')).scope, 'auxiliary');
  }
}

// This is a fixture adapter, not a general-purpose project writer. All input
// paths come from the built-in layouts, and the knowledge file is never written.
function buildBeforeBrowser(pkg, task, runner) {
  const command = 'pnpm run build && ' + runner;
  if (pkg.scripts[task] === command) return;
  assert.equal(pkg.scripts[task], runner, 'Review the existing browser entry: ' + task);
  pkg.scripts[task] = command;
}

function writeChanged(root, path, data) {
  const text = JSON.stringify(data, null, 2) + '\n';
  if (text !== read(root, path)) writeFileSync(join(root, path), text);
}

export function adaptExample(root, layout, report) {
  const changes = dependencyChanges(report);
  if (layout === 'workspace') {
    assert.equal(changes.length, 0);
    const pkg = JSON.parse(read(root, 'package.json'));
    buildBeforeBrowser(pkg, 'test:e2e', 'playwright test');
    buildBeforeBrowser(
      pkg,
      'test:keyboard',
      'playwright test --config apps/web/e2e/playwright.config.ts',
    );
    applyRepair(root);
    writeChanged(root, 'package.json', pkg);
    return false;
  }
  const nx = layout === 'nx';
  const config = nx ? 'apps/web-e2e/playwright.config.mts' : 'playwright.config.ts';
  const manifest = nx ? 'apps/web/package.json' : 'package.json';
  const data = JSON.parse(read(root, manifest));
  if (!nx) buildBeforeBrowser(data, 'test:e2e', 'playwright test');
  for (const { path, name, version } of changes) {
    assert.equal(path, nx ? 'apps/web' : '.');
    assert(['vue', 'vue-router', 'pinia'].includes(name));
    data.dependencies ??= {};
    data.dependencies[name] = version;
    delete data.devDependencies?.[name];
  }
  const original = read(root, config);
  const updated = original.replace('forbidOnly: false', 'forbidOnly: Boolean(process.env.CI)');
  assert(updated.includes('forbidOnly: Boolean(process.env.CI)'));
  const record = read(root, governance);
  const note = [
    decision,
    '',
    'The application declares its runtime imports in [' + manifest + '](../' + manifest + ').',
    'The [browser suite](../' + config + ') rejects focused tests in CI.',
    nx
      ? 'The Nx browser target depends on the web build.'
      : 'The browser script builds the application first.',
    'Preserve the current knowledge binding even without a remote.',
    '',
  ].join('\n');
  assert(record.includes('\n## History\n'));
  if (record.includes(decision)) assert(record.includes(note), 'Review the existing decision');
  if (nx) {
    // Both CI and developers can invoke this target without the root wrapper.
    const path = 'apps/web-e2e/project.json';
    const project = JSON.parse(read(root, path));
    const e2e = project.targets.e2e;
    const build = { projects: [data.name], target: 'build' };
    e2e.dependsOn ??= [];
    if (!e2e.dependsOn.some((d) => d.target === 'build' && d.projects?.includes(data.name)))
      e2e.dependsOn.push(build);
    writeChanged(root, path, project);
  }
  writeChanged(root, manifest, data);
  if (updated !== original) writeFileSync(join(root, config), updated);
  if (!record.includes(decision))
    writeFileSync(
      join(root, governance),
      record.replace('\n## History\n', '\n' + note + '\n## History\n'),
    );
  return changes.length > 0;
}

function focusedProbe(root, layout, fixed) {
  const nx = layout === 'nx';
  const suite = {
    spec: nx ? 'apps/web-e2e/src/save.spec.ts' : 'e2e/save.spec.ts',
    title: 'save a book',
  };
  const args = [
    'exec',
    'playwright',
    'test',
    '--config',
    nx ? 'apps/web-e2e/playwright.config.mts' : 'playwright.config.ts',
    '--list',
  ];
  const list = () => expectListed(command(root, 'pnpm', args).output, suite);
  list();
  inject(
    join(root, suite.spec),
    (text) => text.replace("test('", "test.only('"),
    () => {
      const result = command(root, 'pnpm', args, { allowFailure: true });
      checkProbe('forbidOnly', result, suite, fixed);
      console.log('  test.only -> ' + result.code + (fixed ? ' rejected' : ' missed as expected'));
    },
  );
  list();
}

function rootFailure(root, layout) {
  const file = layout === 'single' ? 'src/main.ts' : 'apps/web/src/main.ts';
  const task = layout === 'workspace' ? 'type-check' : 'check';
  inject(
    join(root, file),
    (text) => text + '\nexport const probe: string = 42;\n',
    () => {
      const { code, output } = command(root, 'pnpm', ['run', task], { allowFailure: true });
      assert(code > 0 && /(?:^|\/)src\/main\.ts\(\d+,\d+\): error TS2322:/m.test(output), output);
      console.log('  ' + file + ' TS2322 -> root ' + task + ' exited ' + code);
    },
  );
}

// Exercise the public entry itself. Running "check" or "build" between the
// mutation and the browser command would hide a dependency on stale assets.
async function browserEntry(root, layout, args, title, pass) {
  const web = layout === 'single' ? root : join(root, 'apps/web');
  const dist = join(web, 'dist');
  const index = join(dist, 'index.html');
  const run = (port) => command(root, 'pnpm', args, { port, allowFailure: true });
  const expectPass = ({ code, output }) => {
    assert.equal(code, 0, output);
    assert(output.includes(title) && /\b1 passed\b/.test(output), output);
    assert(existsSync(index), 'Missing production entry after ' + args.join(' '));
    if (layout === 'nx' && args[0] === 'run') assert(output.includes('--skip-nx-cache'), output);
  };
  if (pass === 1) {
    // Only the disposable fixture's generated dist may be removed.
    assert.equal(dirname(root), realpathSync.native(tmpdir()));
    assert.equal(realpathSync.native(dist), dist);
    rmSync(dist, { recursive: true });
  }
  expectPass(run(await freePort()));
  if (pass === 2) return;

  const counter = layout === 'workspace';
  const port = await freePort();
  inject(
    join(web, 'src/App.vue'),
    (s) =>
      counter ? s.replace('count++', 'count += 0') : s.replace('saved = true', 'saved = false'),
    () => {
      const result = run(port);
      if (!pass) {
        expectPass(result);
        console.log('  ' + args.join(' ') + ' · stale build missed as expected');
        return;
      }
      const { code, output } = result;
      assert(code > 0 && output.includes(title) && /\b1 failed\b/.test(output), output);
      assert(
        output.includes('toBeVisible') && output.includes(counter ? 'Count 1' : 'Saved'),
        output,
      );
    },
  );
  if (!pass) return;
  expectPass(run(await freePort()));

  const buildPort = await freePort();
  inject(
    join(web, 'src/main.ts'),
    (s) => s + "\nimport './missing-browser-build-probe';\n",
    () => {
      const { code, output } = run(buildPort);
      assert(code > 0 && output.includes('missing-browser-build-probe'), output);
      assert(!output.includes(title) && !/Running \d+ tests? using/.test(output), output);
    },
  );
  expectPass(run(await freePort()));
  console.log(
    '  ' + args.join(' ') + ' · cold build, stale assets, failed build and recovery passed',
  );
}

async function check(root, layout, pass) {
  const nx = layout === 'nx';
  const workspace = layout === 'workspace';
  if (nx) {
    const graph = JSON.parse(
      command(root, 'pnpm', ['exec', 'nx', 'show', 'project', '@reader/web-e2e', '--json']).stdout,
    );
    assert.equal(graph.root, 'apps/web-e2e');
    assert.equal(graph.targets.e2e.options.cwd, graph.root);
    assert.equal(graph.targets.e2e.options.command, 'playwright test');
    assert.equal(graph.metadata.js.isInPackageManagerWorkspaces, false);
  }
  if (workspace) {
    for (const task of ['type-check', 'lint', 'build']) command(root, 'pnpm', ['run', task]);
  } else {
    const result = command(root, 'pnpm', ['run', 'check']);
    if (nx) assert(result.output.includes('preserve the book id'), result.output);
  }
  for (const task of workspace ? ['test:e2e', 'test:keyboard'] : ['test:e2e']) {
    const title = workspace
      ? task === 'test:e2e'
        ? 'click increments'
        : 'keyboard increments'
      : 'save a book';
    await browserEntry(root, layout, ['run', task], title, pass);
  }
  if (nx)
    await browserEntry(
      root,
      layout,
      ['exec', 'nx', 'run', '@reader/web-e2e:e2e', '--skip-nx-cache', '--output-style=static'],
      'save a book',
      pass,
    );
}

async function run(root, layout, values) {
  prepare(root, layout);
  const initial = state(root);
  const inspect = (fixed) =>
    layout === 'workspace' ? inspectTwice(root, fixed) : inspectStable(root);
  const before = inspect(false);
  validate(before, layout, false);
  install(root, values);
  await check(root, layout, 0);
  if (layout !== 'workspace') focusedProbe(root, layout, false);
  assert.deepEqual(state(root), initial);
  let previous = initial;
  for (const pass of [1, 2]) {
    const report = inspect(pass === 2);
    if (adaptExample(root, layout, report)) {
      command(root, 'pnpm', [
        'install',
        '--lockfile-only',
        '--no-frozen-lockfile',
        '--ignore-scripts',
        ...(values.offline ? ['--offline'] : []),
      ]);
    }
    const adapted = state(root);
    const diff = changed(previous.files, adapted.files);
    const expected =
      layout === 'workspace'
        ? [
            'package.json',
            'tsconfig.json',
            'eslint.config.mjs',
            'apps/web/e2e/playwright.config.ts',
            governance,
          ]
        : [
            'pnpm-lock.yaml',
            governance,
            ...(layout === 'nx'
              ? [
                  'apps/web/package.json',
                  'apps/web-e2e/playwright.config.mts',
                  'apps/web-e2e/project.json',
                ]
              : ['package.json', 'playwright.config.ts']),
          ];
    assert.deepEqual(diff, pass === 1 ? expected.sort() : []);
    assert.equal(adapted.index, initial.index);
    assert.equal(adapted.head, initial.head);
    if (pass === 2) assert.deepEqual(adapted, previous);
    const after = inspect(true);
    validate(after, layout, true);
    assert.deepEqual(after.evidence.knowledge, before.evidence.knowledge);
    assert.deepEqual(
      after.members.map((m) => [m.path, m.kind]),
      before.members.map((m) => [m.path, m.kind]),
    );
    assert.equal(after.evidence.records.length, 1);
    assert.equal(after.evidence.record, 'v1.18');
    console.log(
      '  pass ' +
        pass +
        ' · changed ' +
        diff.length +
        ' · ' +
        after.evidence.knowledge.repository +
        ' preserved',
    );
    install(root, { offline: values.offline });
    if (pass === 1) {
      if (layout !== 'workspace') focusedProbe(root, layout, true);
      rootFailure(root, layout);
    }
    await check(root, layout, pass);
    assert.deepEqual(state(root), adapted);
    previous = adapted;
    console.log(
      '  frozen install, root checks and Chromium passed' +
        (layout === 'nx' ? ' · backend and uncached Nx target passed' : ''),
    );
  }
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: {
      layout: { type: 'string' },
      offline: { type: 'boolean' },
      keep: { type: 'boolean' },
      'install-browser': { type: 'boolean' },
    },
  });
  assert(
    !(values.offline && values['install-browser']),
    'Choose either --offline or --install-browser',
  );
  for (const layout of values.layout ? [values.layout] : Object.keys(fixtures)) {
    assert(Object.hasOwn(fixtures, layout), 'Expected --layout single|workspace|nx');
    console.log('Checking ' + layout);
    const example = resolve(import.meta.dirname, '../examples', fixtures[layout]);
    await withFixture(example, values.keep, (root) => run(root, layout, values));
  }
  console.log('PASS · no second-pass changes to files, index, status or HEAD');
}
