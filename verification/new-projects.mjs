import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { verifyHistory } from './continuity.mjs';
import { command, freePort, git, inject, snapshot, checkProbe, expectListed } from './support.mjs';

const repo = resolve(import.meta.dirname, '..');
export const layouts = ['single', 'workspace', 'nx'];
const read = (root, file) => readFileSync(join(root, file), 'utf8');
const identity = [
  '-c',
  'user.name=Plumbline Trial',
  '-c',
  'user.email=trial@example.invalid',
  '-c',
  'commit.gpgsign=false',
];
const focused = { spec: 'e2e/smoke.spec.ts', title: 'production app is interactive' };

function unpack(parent) {
  const python = process.platform === 'win32' ? 'python' : 'python3';
  const archive = join(parent, 'skills.zip');
  const skills = join(parent, 'skills');
  for (const action of ['build', 'verify', 'install']) {
    command(parent, python, [
      '-B',
      '-X',
      'utf8',
      join(repo, 'scripts/bundle/bundle.py'),
      action,
      '--archive',
      archive,
      ...(action === 'install' ? ['--dest', skills] : []),
    ]);
  }
  console.log('Verified ZIP', createHash('sha256').update(readFileSync(archive)).digest('hex'));
  return join(skills, 'engineering-standards/scripts');
}

function clean(root) {
  assert.equal(git(root, 'remote'), '');
  assert.equal(git(root, 'status', '--porcelain', '--untracked-files=all'), '');
}

function clone(parent, from, name) {
  const root = join(parent, name);
  git(parent, 'clone', '-q', '--no-local', from, root);
  git(root, 'remote', 'remove', 'origin');
  clean(root);
  assert(!existsSync(join(root, 'node_modules')));
  assert.equal(git(root, 'rev-parse', 'HEAD'), git(from, 'rev-parse', 'HEAD'));
  return root;
}

function generate(parent, tools, layout, offline) {
  const name = 'reader-' + layout;
  const source = join(parent, 'seed');
  mkdirSync(source);
  const generate = (args, options) =>
    command(
      parent,
      process.execPath,
      [
        join(tools, 'scaffold.mjs'),
        source,
        '--layout',
        layout,
        '--name',
        name,
        '--repository',
        'sample-org/reader',
        ...args,
      ],
      options,
    );
  generate(['--dry-run']);
  assert.deepEqual(snapshot(source), {});
  const result = JSON.parse(generate([]).stdout);
  assert.equal(result.layout, layout);
  const original = snapshot(source);
  const rejected = generate([], { allowFailure: true });
  assert(rejected.code > 0 && rejected.output.includes('Refusing non-empty'));
  assert.deepEqual(snapshot(source), original);
  for (const key of ['coding-session', 'decision', 'task']) {
    const text = read(source, 'docs/knowledge/schemas/' + key + '.md');
    assert(text.includes('permalink: ' + name + '/schemas/' + key + '\n'));
    assert(text.includes('AGPL-3.0-or-later'));
  }
  assert(read(source, 'THIRD_PARTY_NOTICES.md').includes('AGPL-3.0-or-later'));
  assert(
    read(source, 'docs/knowledge/schemas/LICENSE').includes('GNU AFFERO GENERAL PUBLIC LICENSE'),
  );
  assert(read(source, 'LICENSE').includes('MIT License'));
  command(source, 'pnpm', ['install', '--no-frozen-lockfile', ...offline]);
  command(source, 'pnpm', ['run', 'format']);
  git(source, 'add', '.');
  git(source, ...identity, 'commit', '-qm', 'chore: initialize trial');
  git(
    source,
    'ls-files',
    '--error-unmatch',
    'pnpm-lock.yaml',
    '.codex/basic-memory.json',
    '.codex/hooks.json',
    '.codex/config.toml',
    '.agents/skills/project-knowledge/SKILL.md',
  );
  const root = clone(parent, source, 'checkout');
  assert.deepEqual(snapshot(root), snapshot(source));
  const facts = JSON.parse(
    command(parent, process.execPath, [join(tools, 'inspect.mjs'), root]).stdout,
  );
  assert.equal(facts.layout, layout);
  assert.deepEqual(facts.problems, []);
  assert.deepEqual(facts.hints, []);
  assert.deepEqual(facts.runtimeDependencies[0].missing, []);
  assert.equal(facts.evidence.knowledge.primaryProject, name);
  assert.equal(facts.evidence.knowledge.repository, 'sample-org/reader');
  assert.equal(facts.evidence.knowledge.status, 'preserve');
  assert.equal(facts.evidence.hasLock, true);
  assert.deepEqual(
    facts.e2eSuites.map((s) => s.review),
    [[]],
  );
  console.log(
    '  fresh checkout',
    git(root, 'rev-parse', '--short', 'HEAD').trim(),
    '· lock',
    snapshot(root)['pnpm-lock.yaml'].slice(0, 12),
  );
  return root;
}

export function rejected(result, expected) {
  assert(result.code > 0, 'Fault unexpectedly passed: ' + expected.join(', '));
  for (const test of expected) {
    assert(
      typeof test === 'string' ? result.output.includes(test) : test.test(result.output),
      'Missing diagnostic ' + test + '\n' + result.output.slice(-1800),
    );
  }
  console.log('  rejected', result.code, '·', expected.join(' '));
}

function installChecks(root, app, offline) {
  const frozen = ['install', '--frozen-lockfile', ...offline];
  const lock = snapshot(root)['pnpm-lock.yaml'];
  command(root, 'pnpm', frozen);
  const reject = (args, ...matches) =>
    rejected(command(root, 'pnpm', args, { allowFailure: true }), matches);
  inject(
    join(root, app, 'package.json'),
    (text) => {
      const pkg = JSON.parse(text);
      pkg.dependencies.vue = '0.0.0';
      return JSON.stringify(pkg);
    },
    () => reject(frozen, 'ERR_PNPM_OUTDATED_LOCKFILE', 'vue', '0.0.0'),
  );
  inject(
    join(root, 'package.json'),
    (text) => text.replaceAll('>=24.21.0 <25', '>=999.0.0'),
    () => {
      for (const args of [frozen, ['run', 'bundle'], ['exec', 'tsc', '-v']])
        reject(args, 'ERR_PNPM_BAD_RUNTIME_VERSION', '999.0.0');
    },
  );
  command(root, 'pnpm', frozen);
  command(root, 'pnpm', ['exec', 'tsc', '-v']);
  assert.equal(snapshot(root)['pnpm-lock.yaml'], lock);
}

function inspectBuild(root, app, output) {
  assert(
    /Tests\s+\d+ passed/.test(output) && /Test Files\s+3 passed/.test(output),
    output.slice(-1300),
  );
  const html = read(root, app + 'dist/index.html');
  const asset = html.match(/src="\/(assets\/[^"]+\.js)"/)?.[1];
  assert(asset && existsSync(join(root, app, 'dist', asset)), 'Missing production asset');
}

async function smoke(root) {
  const result = command(root, 'pnpm', ['run', 'test:e2e'], { port: await freePort() });
  assert(
    result.output.includes(focused.title) && /\b1 passed\b/.test(result.output),
    result.output.slice(-1400),
  );
}

async function failureChecks(root, app) {
  const component = app + 'src/App.vue';
  const unit = app + 'src/__tests__/count.test.ts';
  const probe = (file, mutate, run) => inject(join(root, file), mutate, run);
  const bad = (args, ...checks) =>
    rejected(command(root, 'pnpm', args, { allowFailure: true }), checks);
  const lint = (file, mutate, rule) =>
    probe(file, mutate, () => bad(['run', 'ci:lint'], file, rule));
  lint(
    app + 'src/count.ts',
    (t) => t + '\nPromise.resolve();\n',
    '@typescript-eslint/no-floating-promises',
  );
  lint(
    component,
    (t) => t.replace('</script>', 'Promise.resolve();\n</script>'),
    '@typescript-eslint/no-floating-promises',
  );
  lint(
    component,
    (t) => t.replace('<button type', '<button v-for="i in [1]" :title="String(i)" type'),
    'vue/require-v-for-key',
  );
  lint(component, (t) => t.replace('44px;', '44wrong;'), 'declaration-property-value-no-unknown');
  probe(
    component,
    (t) => t.replace('{{ count }}', '{{ nonexistentCounter }}'),
    () => bad(['run', 'build'], /src\/App\.vue\(\d+,\d+\): error TS2339:.*nonexistentCounter/),
  );
  probe(
    unit,
    (t) => t.replace('toBe(1)', 'toBe(9)'),
    () => bad(['exec', 'vitest', 'run', unit], unit, 'counts one step', 'expected 1 to be 9'),
  );
  probe(
    focused.spec,
    (t) => t + '\nexport const probe: string = 1;\n',
    () => bad(['run', 'type-check'], /e2e\/smoke\.spec\.ts\(\d+,\d+\): error TS2322:/),
  );
  const list = ['exec', 'playwright', 'test', '--list'];
  expectListed(command(root, 'pnpm', list).output, focused);
  probe(
    focused.spec,
    (t) => t.replace("test('", "test.only('"),
    () => {
      for (const [kind, args] of [
        ['playwright/no-focused-test', ['exec', 'eslint', focused.spec]],
        ['forbidOnly', list],
      ]) {
        checkProbe(kind, command(root, 'pnpm', args, { allowFailure: true }), focused, true);
        console.log('  rejected', kind);
      }
    },
  );
  expectListed(command(root, 'pnpm', list).output, focused);
  const port = await freePort();
  probe(
    focused.spec,
    (t) => t.replace("'Count 1'", "'Count 98'"),
    () => {
      const result = command(root, 'pnpm', ['exec', 'playwright', 'test', '--project=chromium'], {
        port,
        allowFailure: true,
      });
      rejected(result, [focused.spec, focused.title, 'Count 98', 'toBeVisible', '1 failed']);
    },
  );
}

export function hooks(root, extension = 'ts') {
  // Use the disposable seed, never the user's hooks or worktree.
  const env = { CI: '', GIT_CONFIG_GLOBAL: join(root, '.git', 'trial-config') };
  command(root, 'pnpm', ['run', 'hooks:install'], { env });
  const commit = (message) =>
    command(root, 'git', [...identity, 'commit', '-m', message], { allowFailure: true, env });
  const success = (message) => {
    const result = commit(message);
    assert.equal(result.code, 0, result.output.slice(-1500));
  };
  const file = 'src-hook.' + extension;
  const path = join(root, file);
  const text = 'export const sample=1\n' + '// line\n'.repeat(10);
  const head = git(root, 'rev-parse', 'HEAD');
  writeFileSync(path, text);
  git(root, 'add', file);
  rejected(commit('bad message'), ['subject-empty', 'type-empty']);
  assert.equal(git(root, 'rev-parse', 'HEAD'), head);
  writeFileSync(path, text);
  git(root, 'add', file);
  writeFileSync(path, text + '// local draft\n');
  success('test: format only staged content');
  const committed = git(root, 'show', 'HEAD:' + file);
  assert(committed.includes('sample = 1;') && !committed.includes('local draft'), committed);
  assert(read(root, file).includes('local draft'));
  writeFileSync(path, committed);
  const renamed = 'hook-renamed.' + extension;
  git(root, 'mv', file, renamed);
  success('test: rename hook probe');
  git(root, 'rm', renamed);
  success('test: delete hook probe');
  writeFileSync(join(root, 'hook-note.txt'), 'unchanged\n');
  git(root, 'add', 'hook-note.txt');
  success('test: accept unmatched files');
  writeFileSync(path, 'export const broken = ;\n');
  git(root, 'add', file);
  rejected(commit('test: reject invalid source'), [file, /error|unexpected/i]);
  writeFileSync(path, committed);
  git(root, 'add', file);
  success('test: recover a valid source');
  clean(root);
  console.log(
    '  hooks · partial staging, rename, deletion, unmatched, invalid message and source, recovery passed',
  );
}

function nxChecks(root) {
  const graph = JSON.parse(
    command(root, 'pnpm', ['exec', 'nx', 'show', 'project', '@reader-nx/web', '--json']).stdout,
  );
  assert.equal(graph.root, 'apps/web');
  assert.equal(graph.targets.bundle.cache, true);
  // Project selection exercises Nx's JS matcher even if hashing uses native code.
  const selected = (patterns) =>
    JSON.parse(
      command(root, 'pnpm', ['exec', 'nx', 'show', 'projects', '--projects=' + patterns, '--json'])
        .stdout,
    );
  assert.deepEqual(selected('@reader-*/w*'), ['@reader-nx/web']);
  assert.deepEqual(selected('@reader-*/*,!@reader-*/w*'), []);
  const build = (...args) =>
    command(root, 'pnpm', [
      'exec',
      'nx',
      'run',
      '@reader-nx/web:bundle',
      '--output-style=static',
      ...args,
    ]).output;
  const cached = /read the output from the cache|local cache|existing outputs match/i;
  assert(build('--skip-nx-cache').includes('modules transformed'));
  build();
  const hit = build();
  assert(cached.test(hit), hit);
  inject(
    join(root, 'tsconfig.json'),
    (t) => t + '\n',
    () => {
      const result = build();
      assert(!cached.test(result) && result.includes('modules transformed'), result);
    },
  );
  console.log(
    '  Nx · project selection, exclusion, uncached bundle, cache hit and invalidation passed',
  );
}

// A misplaced scratch checkout must never double the test suite. Exercise the
// actual installed Vitest matcher, including the legitimate nested app path.
function testDiscovery(root, app) {
  const scratch = join(root, '.validation');
  assert(!existsSync(scratch));
  const duplicate = join(scratch, 'clean', app, 'src/__tests__');
  mkdirSync(duplicate, { recursive: true });
  try {
    writeFileSync(
      join(duplicate, 'count.test.ts'),
      "throw new Error('unexpected scratch suite');\n",
    );
    const list = command(root, 'pnpm', ['exec', 'vitest', 'list', '--filesOnly']).output;
    assert(!list.includes('.validation/'), list);
    for (const path of [
      app + 'src/__tests__/count.test.ts',
      'tests/knowledge.test.ts',
      'tests/knowledge-review.test.ts',
    ])
      assert(list.includes(path), list);
  } finally {
    assert(
      !lstatSync(scratch).isSymbolicLink() &&
        dirname(realpathSync.native(scratch)) === realpathSync.native(root),
    );
    rmSync(scratch, { recursive: true });
  }
  console.log(
    '  Vitest · application and knowledge tests included, nested validation copy excluded',
  );
}

// The Vue wrapper can use bundled HTML formatting. Exercise the separate CLI directly.
function checkBeautifier(root) {
  const require = createRequire(join(root, 'package.json'));
  const fromUtils = createRequire(require.resolve('@vue/test-utils'));
  const cli = fromUtils.resolve('js-beautify/js/bin/js-beautify.js');
  const dir = mkdtempSync(join(root, 'tests', 'matcher-'));
  const original = 'if(true){check()}\n';
  const readProbe = (file) => readFileSync(join(dir, file), 'utf8');
  try {
    mkdirSync(join(dir, 'nested space'));
    mkdirSync(join(dir, 'node_modules'));
    writeFileSync(join(dir, '.editorconfig'), '[nested space/*.js]\nindent_size = 3\n');
    const excluded = ['nested space/skip.js', 'node_modules/format-ignore.js'];
    for (const file of ['format-main.js', 'nested space/format-child.js', ...excluded])
      writeFileSync(join(dir, file), original);
    command(root, process.execPath, [
      cli,
      '--editorconfig',
      'tests/' + basename(dir) + '/**/format-*.js',
    ]);
    assert(readProbe('format-main.js').includes('\n  check()'));
    assert(readProbe('nested space/format-child.js').includes('\n   check()'));
    for (const file of excluded) assert.equal(readProbe(file), original);
  } finally {
    assert(
      !lstatSync(dir).isSymbolicLink() &&
        dirname(realpathSync.native(dir)) === realpathSync.native(join(root, 'tests')),
    );
    rmSync(dir, { recursive: true });
  }
}

function vueToolChecks(root, app) {
  checkBeautifier(root);
  const test = join(root, app, 'src/__tests__/mount.test.ts');
  writeFileSync(
    test,
    `// @vitest-environment jsdom
import { expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../App.vue'
test('component interaction', async () => {
  const wrapper = mount(App)
  await wrapper.get('button').trigger('click')
  expect(wrapper.html()).toContain('Count 1')
  wrapper.unmount()
})
`,
    { flag: 'wx' },
  );
  try {
    command(root, 'pnpm', ['exec', 'vitest', 'run', 'mount.test.ts']);
  } finally {
    rmSync(test);
  }
  console.log('  Vue Test Utils · mount, click, HTML, glob and EditorConfig passed');
}

async function verify(parent, tools, layout, options) {
  console.log('Checking', layout);
  mkdirSync(parent);
  const offline = options.offline ? ['--offline'] : [];
  const app = layout === 'single' ? '' : 'apps/web/';
  const root = generate(parent, tools, layout, offline);
  const before = snapshot(root);
  const isolated = join(parent, 'empty-cache');
  const cold = command(root, process.execPath, ['scripts/knowledge.mjs', 'mcp'], {
    env: { PROJECT_MEMORY_CACHE: isolated },
    allowFailure: true,
  });
  rejected(cold, ['pnpm knowledge:setup']);
  assert(!existsSync(join(isolated, 'runtime-0.24.1')));
  installChecks(root, app, offline);
  vueToolChecks(root, app);
  testDiscovery(root, app);
  if (options['install-browser'])
    command(root, 'pnpm', ['exec', 'playwright', 'install', 'chromium']);
  inspectBuild(root, app, command(root, 'pnpm', ['run', 'check']).output);
  await smoke(root);
  console.log(
    '  frozen install, root checks and production Chromium passed without knowledge service',
  );
  if (layout === 'nx') nxChecks(root);
  await failureChecks(root, app);
  assert.deepEqual(snapshot(root), before);
  inspectBuild(root, app, command(root, 'pnpm', ['run', 'check']).output);
  await smoke(root);
  clean(root);
  assert.deepEqual(snapshot(root), before);
  console.log('  recovery · checks, Chromium and all source hashes passed');
  hooks(join(parent, 'seed'));
  const project = 'reader-' + layout;
  verifyHistory(root, project, app, isolated);
  if (options.live) {
    const peer = clone(parent, root, 'peer');
    const cache = process.env.PLUMBLINE_TEST_CACHE || join(parent, 'memory-cache');
    const { verifyLive } = await import('./live-memory.mjs');
    await verifyLive(root, peer, project, app, resolve(cache));
    if (options.session) {
      const { verifySession } = await import('./readback.mjs');
      verifySession(root, resolve(cache));
    }
  }
  console.log('PASS', layout, options.live ? '· live MCP verified' : '· live MCP not run');
}

async function main() {
  const { values } = parseArgs({
    options: {
      layout: { type: 'string' },
      offline: { type: 'boolean' },
      keep: { type: 'boolean' },
      live: { type: 'boolean' },
      session: { type: 'boolean' },
      'install-browser': { type: 'boolean' },
    },
  });
  if (values.layout !== undefined)
    assert(layouts.includes(values.layout), 'Expected single, workspace or nx');
  assert(!values.session || values.live, '--session requires --live');
  assert(
    !(values.offline && values['install-browser']),
    'Choose either --offline or --install-browser',
  );
  await withInstalledSkills(values.keep, async (folder, tools) => {
    for (const layout of values.layout ? [values.layout] : layouts)
      await verify(join(folder, layout), tools, layout, values);
  });
}

export async function withInstalledSkills(keep, run) {
  const parent = realpathSync.native(tmpdir());
  const folder = mkdtempSync(join(parent, 'pl-new-'));
  try {
    await run(folder, unpack(folder));
  } finally {
    if (keep) console.log('Retained copy: ' + folder);
    else {
      assert.equal(dirname(folder), parent);
      assert(
        basename(folder).startsWith('pl-new-') &&
          !lstatSync(folder).isSymbolicLink() &&
          realpathSync.native(folder) === folder,
      );
      rmSync(folder, { recursive: true, maxRetries: 4 });
    }
  }
}

if (import.meta.main) await main();
