import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  lstatSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

const inspector = resolve(
  import.meta.dirname,
  '../skills/engineering-standards/scripts/inspect.mjs',
);
const generated = new Set([
  '.git',
  '.nx',
  'node_modules',
  'dist',
  'playwright-report',
  'test-results',
  '.pnpm-store',
]);

export function snapshot(root) {
  const files = {};
  function visit(dir) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (generated.has(entry.name)) continue;
      const path = dir ? dir + '/' + entry.name : entry.name;
      if (entry.isDirectory()) visit(path);
      else {
        assert(entry.isFile(), 'Unexpected link or special file in sample: ' + path);
        files[path] = createHash('sha256')
          .update(readFileSync(join(root, path)))
          .digest('hex');
      }
    }
  }
  visit('');
  return files;
}

// All commands, arguments and target files are fixed here. Never accept a user project as a target.
export function command(
  root,
  program,
  args,
  { port, allowFailure = false, env: extra, timeout = 300_000 } = {},
) {
  const env = {
    ...process.env,
    NX_DAEMON: 'false',
    NX_NO_CLOUD: 'true',
    NX_INTERACTIVE: 'false',
    NX_TUI: 'false',
    NX_ISOLATE_PLUGINS: 'false',
    CI: 'true',
    NO_COLOR: '1',
    PLAYWRIGHT_HTML_OPEN: 'never',
    ...extra,
  };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'FORCE_COLOR'])
    delete env[key];
  if (port) env.SMOKE_PORT = String(port);
  const win = process.platform === 'win32' && program === 'pnpm';
  const result = spawnSync(win ? 'cmd.exe' : program, win ? ['/d', '/c', program, ...args] : args, {
    cwd: root,
    env,
    encoding: 'utf8',
    windowsHide: true,
    timeout,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  const output = stripVTControlCharacters(result.stdout + '\n' + result.stderr).replaceAll(
    '\\',
    '/',
  );
  if (result.signal || result.status === null || (!allowFailure && result.status !== 0)) {
    throw Error(
      [program, ...args].join(' ') +
        ' failed (' +
        (result.signal ?? result.status) +
        ')\n' +
        output.slice(-2500),
    );
  }
  return { code: result.status, stdout: result.stdout, output };
}

export function git(root, ...args) {
  return command(root, 'git', ['-c', 'core.hooksPath=.git/no-hooks', ...args]).stdout;
}

export function inspectStable(root) {
  const before = snapshot(root);
  const status = () =>
    git(root, '--no-optional-locks', 'status', '--porcelain', '--untracked-files=all');
  const initial = status();
  const inspect = () => command(root, process.execPath, [inspector, root]).stdout;
  const first = inspect();
  assert.equal(inspect(), first, 'Inspection changed between runs');
  assert.deepEqual(snapshot(root), before);
  assert.equal(status(), initial);
  const data = JSON.parse(first);
  assert.equal(data.root, realpathSync.native(root));
  assert.equal(data.gitRoot, data.root);
  return data;
}

export function inject(path, mutate, run) {
  const original = readFileSync(path);
  const changed = mutate(original.toString('utf8'));
  assert.notEqual(changed, original.toString('utf8'), 'Injection did not change the test');
  try {
    writeFileSync(path, changed);
    return run();
  } finally {
    writeFileSync(path, original);
  }
}

export function expectListed(output, suite) {
  assert(
    output.includes(basename(suite.spec)) &&
      output.includes(suite.title) &&
      /Total: 1 test in 1 file\b/.test(output),
    'Expected exactly one test: ' + suite.title + '\n' + output,
  );
}

export function checkProbe(kind, result, suite, shouldReject) {
  const { code, output } = result;
  if (!shouldReject) {
    assert.equal(code, 0, 'Expected the original coverage gap\n' + output);
    if (kind === 'forbidOnly' || kind === '--forbid-only') expectListed(output, suite);
    return;
  }
  assert(code > 0, 'Expected a rejection for ' + suite.spec + ' (' + kind + ')');
  const lines = output.split(/\r?\n/);
  const rejectsFocus = (source) =>
    lines.some(
      (line) =>
        line.includes('.only') &&
        line.includes(source) &&
        line.includes(basename(suite.spec) + ' ' + suite.title),
    );
  const matches = {
    TS2322: lines.some(
      (line) => line.startsWith(suite.spec + '(') && line.includes('error TS2322:'),
    ),
    'playwright/no-focused-test': lines.some(
      (line, i) =>
        line.trim().endsWith('/' + suite.spec) &&
        /\berror\b.*\bplaywright\/no-focused-test\s*$/.test(lines[i + 1] ?? ''),
    ),
    forbidOnly: rejectsFocus('forbidOnly'),
    '--forbid-only': rejectsFocus('--forbid-only'),
  };
  assert(
    matches[kind],
    'Missing ' + kind + ' diagnostic for ' + suite.spec + '\n' + output.slice(-2000),
  );
}

export async function freePort() {
  const server = createServer();
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const port = server.address().port;
  await new Promise((ok) => server.close(ok));
  return port;
}

export async function withFixture(example, keep, run) {
  const source = snapshot(example);
  const parent = realpathSync.native(tmpdir());
  const root = mkdtempSync(join(parent, 'plumbline-'));
  try {
    cpSync(example, root, { recursive: true, filter: (p) => !generated.has(basename(p)) });
    assert.deepEqual(snapshot(root), source);
    git(root, 'init', '--quiet', '-b', 'main');
    git(root, 'add', '.');
    await run(root, source);
  } finally {
    if (keep) console.log('Retained copy: ' + root);
    else {
      assert.equal(dirname(root), parent);
      assert(!lstatSync(root).isSymbolicLink() && realpathSync.native(root) === root);
      rmSync(root, { recursive: true, maxRetries: 4 });
    }
    assert.deepEqual(snapshot(example), source, 'Original example changed');
  }
}

export function install(root, values) {
  command(root, 'pnpm', [
    'install',
    '--frozen-lockfile',
    '--ignore-scripts',
    ...(values.offline ? ['--offline'] : []),
  ]);
  if (values['install-browser'])
    command(root, 'pnpm', ['exec', 'playwright', 'install', 'chromium']);
}
