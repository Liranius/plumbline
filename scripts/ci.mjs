import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function lintCommits(base, head) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  // A 40-character prefix can resolve in a SHA-256 checkout. Require the full event ID.
  const format = git('rev-parse', '--show-object-format').trim();
  const length = { sha1: 40, sha256: 64 }[format];
  if (![base, head].every((sha) => sha?.length === length && /^[0-9a-f]+$/.test(sha))) {
    throw new Error('Expected pull request base and head SHAs');
  }
  const commits = git('rev-list', '--reverse', '--no-merges', base + '..' + head).trim();
  if (!commits) throw new Error('No new commits in the pull request');
  const cli = fileURLToPath(new URL('./cli.js', import.meta.resolve('@commitlint/cli')));
  for (const sha of commits.split('\n')) {
    console.log('Checking commit', sha);
    execFileSync(process.execPath, [cli, '--verbose'], {
      input: git('show', '--no-patch', '--format=%B', sha),
      stdio: ['pipe', 'inherit', 'inherit'],
    });
  }
}

export function verifySteps(event, steps) {
  const required = [
    'checkout',
    'node',
    'pnpm',
    'install',
    'snapshot',
    'build',
    'verify',
    'python',
    'checks',
    'governance',
    'knowledge',
    'clean',
  ];
  if (event === 'pull_request') required.push('commits');
  if (event === 'workflow_dispatch') required.push('dependencies', 'dual', 'existing', 'generated');
  const failed = required.filter((id) => steps[id]?.outcome !== 'success');
  if (failed.length) throw new Error('Required steps did not succeed: ' + failed.join(', '));
}

if (import.meta.main) {
  const { BASE_SHA, HEAD_SHA, GITHUB_EVENT_NAME, STEP_RESULTS } = process.env;
  if (process.argv[2] === 'commits') lintCommits(BASE_SHA, HEAD_SHA);
  else if (process.argv[2] === 'verify') verifySteps(GITHUB_EVENT_NAME, JSON.parse(STEP_RESULTS));
  else throw new Error('Expected commits or verify');
}
