import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [path, ...tasks] = process.argv.slice(2);
if (!path || !tasks.length || tasks.some((s) => !/^[a-zA-Z0-9_][-a-zA-Z0-9:_]*$/.test(s)))
  throw Error('verify.mjs <package-dir> <script> ...');
const cwd = resolve(path);
const scripts = JSON.parse(readFileSync(resolve(cwd, 'package.json'), 'utf8')).scripts || {};
let failed = false;
for (const task of tasks) {
  const command = 'pnpm run ' + task;
  const present = Object.hasOwn(scripts, task);
  const win = process.platform === 'win32';
  const result = present
    ? spawnSync(win ? 'cmd.exe' : 'pnpm', win ? ['/d', '/s', '/c', command] : ['run', task], {
        cwd,
        stdio: ['ignore', 2, 2],
        windowsHide: true,
      })
    : null;
  const status = !present
    ? '未运行'
    : result.error
      ? '外部条件阻塞'
      : result.status === 0
        ? '通过'
        : '失败';
  console.log(
    JSON.stringify({
      cwd,
      command,
      status,
      exit: result?.status ?? null,
      signal: result?.signal,
      reason: result?.error?.code || (!present ? 'missing script' : undefined),
    }),
  );
  if (status !== '通过') failed = true;
}
if (failed) process.exitCode = 1;
