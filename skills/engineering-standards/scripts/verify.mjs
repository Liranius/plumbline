import { spawnSync } from 'node:child_process';
import {
  closeSync,
  createReadStream,
  mkdtempSync,
  openSync,
  readFileSync,
  realpathSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, sep } from 'node:path';
import { createInterface } from 'node:readline';
import { stripVTControlCharacters } from 'node:util';

const args = process.argv.slice(2);
const compact = args.includes('--compact');
if (compact) args.splice(args.indexOf('--compact'), 1);
const [path, ...tasks] = args;
if (
  !path ||
  path.startsWith('--') ||
  !tasks.length ||
  tasks.some((s) => !/^[a-zA-Z0-9_][-a-zA-Z0-9:_]*$/.test(s))
)
  throw Error('verify.mjs [--compact] <package-dir> <script> ...');
const cwd = realpathSync.native(path);
const scripts = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')).scripts || {};

function logDirectory() {
  const parent = realpathSync.native(tmpdir());
  const rel = relative(cwd, parent);
  if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))
    throw Error('Choose a temporary directory outside the project for verification logs');
  return mkdtempSync(join(parent, 'plumbline-verify-'));
}

// Preserve the raw stream outside the project. Never infer coverage from an exit code.
async function summarize(log, failed) {
  const lines = createInterface({ input: createReadStream(log), crlfDelay: Infinity });
  const samples = new Set();
  const summaries = [];
  const tail = [];
  let signals = 0;
  let summaryCount = 0;
  let blocked;
  const notices = new Set();
  for await (const raw of lines) {
    const line = stripVTControlCharacters(raw).trim();
    if (!line) continue;
    const excerpt = line.slice(0, 240);
    if (tail.length === 3) tail.shift();
    tail.push(excerpt);
    if (
      /^(?:Tests?\s+\d+|(?:ℹ |# )?(?:tests|pass|fail|skipped|cancelled) \d+$|\d+ (?:passed|failed|skipped|flaky|interrupted)\b)/i.test(
        line,
      )
    ) {
      summaryCount++;
      if (summaries.length < 6) summaries.push(excerpt);
    }
    const code = line.match(/\b(EPERM|EACCES)\b/);
    if (code && failed) blocked ??= code[1];
    for (const match of line.matchAll(
      /\b(warn(?:ing)?|skipped|cancelled|interrupted|flaky|todo|pending|timed out)\b/gi,
    ))
      notices.add(match[0].toLowerCase());
    if (
      code ||
      /\b(?:error|warn(?:ing)?|fail(?:ed|ure)?|flaky|skipped|cancelled|interrupted|timeout|TS\d{4,}|ERR_\w+)\b|[✗×]|:\d+:\d+/i.test(
        line,
      )
    ) {
      signals++;
      if (samples.size < 5) samples.add(excerpt);
    }
  }
  return {
    log,
    summaries,
    summaryCount,
    signals,
    notices: [...notices],
    diagnostics: [...samples],
    tail: failed ? tail : undefined,
    possibleBlocker: blocked,
  };
}

let failed = false;
let directory;
for (const [index, task] of tasks.entries()) {
  const command = 'pnpm run ' + task;
  const present = Object.hasOwn(scripts, task);
  const win = process.platform === 'win32';
  let log, fd, result;
  if (present) {
    if (compact) {
      directory ??= logDirectory();
      log = join(directory, index + 1 + '.log');
      fd = openSync(log, 'wx', 0o600);
    }
    try {
      result = spawnSync(
        win ? 'cmd.exe' : 'pnpm',
        win ? ['/d', '/s', '/c', command] : ['run', task],
        {
          cwd,
          stdio: ['ignore', fd ?? 2, fd ?? 2],
          windowsHide: true,
        },
      );
    } finally {
      if (fd !== undefined) closeSync(fd);
    }
  }
  const status = !present
    ? '未运行'
    : result.error
      ? '外部条件阻塞'
      : result.status === 0
        ? '通过'
        : '失败';
  const entry = {
    cwd,
    command,
    status,
    exit: result?.status ?? null,
    signal: result?.signal,
    reason: result?.error?.code || (!present ? 'missing script' : undefined),
  };
  if (compact) {
    entry.scope = 'script exit only';
    if (log) Object.assign(entry, await summarize(log, status !== '通过'));
  }
  console.log(JSON.stringify(entry));
  if (status !== '通过') failed = true;
}
if (failed) process.exitCode = 1;
