import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, lstatSync, realpathSync } from 'node:fs';
import { join, matchesGlob, relative, posix } from 'node:path';
import { parseArgs } from 'node:util';

import { playwright } from './e2e.mjs';
import { governance, installEvidence, knowledgeBinding } from './governance.mjs';
import { applicationDependencies } from './runtime.mjs';
import { dependencyChanges } from './adoption.mjs';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { summary: { type: 'string' }, compact: { type: 'boolean' } },
});
if (
  positionals.length > 1 ||
  ![undefined, 'en', 'zh'].includes(values.summary) ||
  (values.summary && values.compact)
) {
  throw Error('Usage: node inspect.mjs [directory] [--summary en|zh | --compact]');
}
// Git expands Windows 8.3 names, so compare the same physical paths on both sides.
const start = realpathSync.native(positionals[0] ?? '.');
if (!lstatSync(start).isDirectory()) throw Error('Expected a directory');
const problems = [];
const gitState = { status: 'unknown', failures: [] };
function git(cwd, operation, args, optional = false) {
  const p = spawnSync('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false', ...args], {
    cwd,
    env: { ...process.env, LC_ALL: 'C' },
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15000,
  });
  if (p.status === 0) return p.stdout.trimEnd();
  if (optional && p.status === 1) return null;
  if (operation === 'root' && p.status === 128 && /^fatal: not a git repository/i.test(p.stderr)) {
    gitState.status = 'not-repository';
    return null;
  }
  const reason = p.error?.code ?? p.signal ?? 'exit ' + p.status;
  gitState.failures.push({ operation, reason });
  gitState.status = 'blocked';
  problems.push('Git ' + operation + ': ' + reason);
  return null;
}
// An explicit directory is a hard boundary, even inside a larger checkout.
const top = git(start, 'root', ['rev-parse', '--show-toplevel']);
const checkout = top && realpathSync.native(top);
const root = positionals.length || !checkout ? start : checkout;
const gitRoot = checkout && !relative(root, checkout) ? root : null;
if (checkout) gitState.status = gitRoot ? 'ready' : 'subdirectory';
const configs = [],
  members = [],
  packages = [],
  markdown = [],
  sources = [],
  projects = [],
  manifests = new Map(),
  definitions = [],
  vueFiles = [],
  styles = [],
  tests = [],
  platform = [],
  directives = [];
const ignore = new Set([
  '.git',
  'node_modules',
  '.nx',
  '.idea',
  '.cache',
  '.pnpm-store',
  '.turbo',
  'coverage',
  'dist',
  'dist-ssr',
  'playwright-report',
  'test-results',
  'out-tsc',
  '.output',
  '.runtime',
  '.validation',
]);
const file = (p) => join(root, p);
function read(p) {
  try {
    if (
      p.split('/').some((_, i, a) => {
        const node = file(a.slice(0, i + 1).join('/'));
        return existsSync(node) && lstatSync(node).isSymbolicLink();
      })
    )
      return '';
    if (!existsSync(file(p)) || lstatSync(file(p)).isSymbolicLink()) return '';
    return readFileSync(file(p), 'utf8');
  } catch {
    problems.push('unreadable: ' + p);
    return '';
  }
}
function object(p) {
  try {
    const data = JSON.parse(read(p));
    if (!data || Array.isArray(data) || typeof data !== 'object') throw Error('invalid manifest');
    return data;
  } catch {
    problems.push('check JSON manually: ' + p);
    return {};
  }
}
const manifest = existsSync(file('package.json')) ? object('package.json') : {};
const yaml = read('pnpm-workspace.yaml');
const lines = yaml.match(/^packages:[ \t]*(?:\[[^\]]*\]|(?:\r?\n[ \t]+[^\n]*)*)/m)?.[0];
let patterns = manifest.workspaces?.packages || manifest.workspaces || [];
if (lines) {
  const body = lines.slice(9).trim();
  patterns = body.startsWith('[')
    ? body.slice(1, -1).split(',')
    : body
        .split(/\r?\n/)
        .filter((x) => x.trim().startsWith('-'))
        .map((x) => x.trim().slice(1));
  patterns = patterns
    .map((x) =>
      x
        .trim()
        .replace(/\s+#.*$/, '')
        .replace(/^['"]|['"]$/g, ''),
    )
    .filter(Boolean);
}
if (!Array.isArray(patterns) || !patterns.every((g) => typeof g === 'string')) {
  problems.push('verify workspace membership');
  patterns = [];
}
const matches = (dir) =>
  patterns.some((g) => !g.startsWith('!') && matchesGlob(dir, g.replace(/^\.\//, ''))) &&
  !patterns.some((g) => g.startsWith('!') && matchesGlob(dir, g.slice(1)));
const tracked = [
  'vue',
  'vite',
  'typescript',
  'vue-tsc',
  'nx',
  'turbo',
  'oxlint',
  'eslint',
  'eslint-plugin-oxlint',
  '@biomejs/biome',
  'oxfmt',
  'stylelint',
  'lefthook',
  '@commitlint/cli',
  'vitest',
  '@playwright/test',
  '@nestjs/core',
  'react',
  'nuxt',
  '@vitejs/plugin-vue',
];
function walk(dir = '') {
  let list;
  try {
    list = readdirSync(file(dir), { withFileTypes: true });
  } catch {
    problems.push('cannot scan ' + dir);
    return;
  }
  for (const e of list) {
    const p = dir ? dir + '/' + e.name : e.name;
    if (e.isSymbolicLink() || ignore.has(e.name)) continue;
    if (e.isDirectory()) {
      if (!existsSync(file(p + '/.git'))) walk(p);
      continue;
    }
    if (!e.isFile()) continue;
    if (e.name.endsWith('.vue')) vueFiles.push(p);
    if (/\.md$/i.test(e.name)) markdown.push(p);
    if (/\.[cm]?[jt]sx?$/.test(e.name)) sources.push(p);
    if (e.name === 'package.json') {
      const m = dir ? object(p) : manifest;
      const deps = { ...m.dependencies, ...m.devDependencies, ...m.peerDependencies };
      const kind = !dir ? 'root' : matches(dir) ? 'member' : 'other';
      manifests.set(dir || '.', { kind, data: m });
      if (m.nx?.targets)
        definitions.push({
          name: m.nx.name ?? m.name,
          dir: dir || '.',
          targets: m.nx.targets,
          source: p,
        });
      if (kind !== 'other')
        packages.push({ dir: dir || '.', name: m.name, scripts: m.scripts || {} });
      members.push({
        path: dir || '.',
        kind,
        name: m.name,
        tools: Object.fromEntries(tracked.filter((k) => k in deps).map((k) => [k, deps[k]])),
        scripts: Object.keys(m.scripts || {}),
        nx: Object.keys(m.nx?.targets || {}),
      });
    }
    if (e.name === 'project.json') {
      const j = object(p);
      definitions.push({
        name: j.name ?? manifests.get(dir || '.')?.data.name ?? posix.basename(dir),
        dir: dir || '.',
        targets: j.targets ?? {},
        source: p,
      });
      projects.push({ path: p, name: j.name, targets: Object.keys(j.targets || {}) });
    }
    if (
      /^(AGENTS\.md|CONTRIBUTING\.md|CLAUDE\.md)$/i.test(e.name) ||
      p.endsWith('/project-knowledge/SKILL.md')
    )
      directives.push(p);
    if (
      /^(\.github\/workflows\/.*\.ya?ml|\.gitlab-ci\.yml|azure-pipelines\.yml|Jenkinsfile)$/.test(p)
    )
      platform.push(p);
    if (
      /^(?:\.env(?:\.example|\.template)?|\.node-version|\.editorconfig|\.gitignore|\.gitattributes|\.ox.*|biome\.jsonc?|(?:\.?lefthook|\.?commitlint|\.?stylelint|\.?eslint|tsconfig|vite\.config|vitest\.config|playwright[.-].*config|nx|turbo|pnpm-workspace|pnpm-lock|package-lock|yarn\.lock|go\.mod|knowledge|basic-memory|hooks\.json|config\.toml).*)$/.test(
        e.name,
      )
    )
      configs.push(p);
    if (
      styles.length < 4 &&
      (/\.(css|less|sass|scss|styl|pcss)$/i.test(p) ||
        (/\.vue$/i.test(p) && /<style[\s>]/i.test(read(p))))
    )
      styles.push(p);
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(p)) tests.push(p);
  }
}
walk();
const runtimeDependencies = applicationDependencies(manifests, [...sources, ...vueFiles], read);
const apps = runtimeDependencies.map((app) => app.path);
const status = gitRoot
  ? git(root, 'status', ['status', '--porcelain', '-uno', '--ignore-submodules=all'])
  : null;
const hook = read('lefthook.yml') || read('lefthook.yaml') || read('.lefthook.yml');
const hints = [];
const memoryPath = '.codex/basic-memory.json';
const head = gitRoot ? git(root, 'head', ['rev-parse', '--verify', '--quiet', 'HEAD'], true) : null;
if (gitRoot && !head && gitState.status === 'ready') {
  // A new branch has a symbolic HEAD but no corresponding ref yet.
  const ref = git(root, 'branch', ['symbolic-ref', 'HEAD']);
  if (
    ref &&
    git(root, 'branch-ref', ['show-ref', '--verify', '--quiet', ref], true) === null &&
    gitState.status === 'ready'
  )
    gitState.status = 'unborn';
  else if (gitState.status === 'ready') {
    gitState.status = 'unknown';
    problems.push('Cannot resolve Git HEAD');
  }
}
const trackedMemory =
  head && git(root, 'knowledge-path', ['ls-tree', '--name-only', 'HEAD', '--', memoryPath]);
const previousMemory = trackedMemory
  ? git(root, 'knowledge', ['show', 'HEAD:' + memoryPath])
  : null;
const evidence = {
  ...installEvidence(yaml, platform, read),
  knowledge: knowledgeBinding(
    configs.includes(memoryPath) ? read(memoryPath) : null,
    previousMemory,
  ),
  runtime: read('.node-version').trim(),
  host: process.version,
  engines: manifest.engines,
  devRuntime: manifest.devEngines?.runtime,
  packageManager: manifest.packageManager,
  preCommit: /^pre-commit:/m.test(hook),
  commitMsg: /^commit-msg:/m.test(hook),
  reviewAll: read('scripts/knowledge-review.mjs').includes('--all'),
  ...governance(markdown, read, hints),
  hasLock: existsSync(file('pnpm-lock.yaml')),
  hooksPath: gitRoot ? git(root, 'hooks', ['config', '--get', 'core.hooksPath'], true) : null,
};
for (const { path, missing } of runtimeDependencies) {
  if (missing.length)
    hints.push(
      '核对应用自身的运行依赖 ' + posix.join(path, 'package.json') + '：' + missing.join('、'),
    );
}
if (['review', 'conflict'].includes(evidence.knowledge.status))
  hints.push('核对已有项目知识标识，保留原配置，勿根据目录名或远端重置');
if (evidence.engineStrict === false) hints.push('pnpm-workspace.yaml 显式关闭 engineStrict');
for (const item of evidence.installs)
  if (item.frozen === false) hints.push(item.path + ':' + item.line + ' 显式关闭冻结安装');
const nx = configs.includes('nx.json') ? object('nx.json') : {};
const e2e = playwright({
  configs,
  packages,
  members,
  sources,
  tests,
  platform,
  read,
  hints,
  definitions,
  plugins: Array.isArray(nx.plugins) ? nx.plugins : [],
});
const tools = members.filter((m) => m.kind !== 'other').flatMap((m) => Object.keys(m.tools));
const toolReview = [];
if (apps.length || (configs.some((p) => /vite\.config/.test(p)) && !tools.includes('react'))) {
  for (const dep of [
    'vite',
    'typescript',
    '@vitejs/plugin-vue',
    'vue-tsc',
    'oxlint',
    'eslint',
    'oxfmt',
    'vitest',
    '@playwright/test',
    'lefthook',
    '@commitlint/cli',
    ...(styles.length ? ['stylelint'] : []),
  ]) {
    if (!tools.includes(dep)) toolReview.push(dep);
  }
  for (const dep of toolReview) hints.push('核对依赖 ' + dep);
  if (!evidence.preCommit || !evidence.commitMsg)
    hints.push('核对 pre-commit / commit-msg 实际入口');
  if (!evidence.reviewAll || !directives.some((p) => p.endsWith('project-knowledge/SKILL.md')))
    hints.push('核对知识维护技能、全库复核与作用域检索');
  if (evidence.devRuntime?.onFail !== 'error') hints.push('复验 Node 版本拦截，包括 pnpm exec');
  if (!evidence.runtime || !evidence.packageManager?.startsWith?.('pnpm@') || !evidence.hasLock)
    hints.push('核对运行时、pnpm 和冻结安装');
  if (!platform.length) hints.push('核对协作方式和 CI 平台');
  if (!tests.length) hints.push('核对单测和 E2E 覆盖');
  if (!e2e.e2eSuites.some((s) => s.scope === 'project')) hints.push('核对 Chromium 生产构建冒烟');
  if (!configs.some((p) => /commitlint/.test(p)) && !manifest.commitlint)
    hints.push('核对提交消息规则');
}
const changes = status?.split('\n').filter(Boolean);
const untracked = gitRoot
  ? git(root, 'untracked', ['ls-files', '--others', '--exclude-standard'])
      ?.split('\n')
      .filter(Boolean)
  : null;
gitState.changedCount = changes?.length ?? null;
gitState.untrackedCount = untracked?.length ?? null;
const report = {
  revision: 'v1.18',
  root,
  gitRoot,
  gitState,
  head,
  changes: changes?.slice(0, 30),
  untracked: untracked?.slice(0, 30) ?? null,
  layout:
    configs.includes('nx.json') || (tools.includes('nx') && definitions.length)
      ? 'nx'
      : members.some((m) => m.kind === 'member')
        ? 'workspace'
        : manifest.name
          ? 'single'
          : 'unknown',
  patterns,
  members,
  toolReview,
  projects,
  apps,
  runtimeDependencies,
  otherVuePackages: members.filter((m) => m.kind === 'other' && m.tools.vue).map((m) => m.path),
  configs,
  directives,
  platform,
  styleExamples: styles,
  testCount: tests.length,
  testExamples: tests.slice(0, 5),
  ...e2e,
  evidence,
  hints,
  problems,
  validation: '未运行。仅静态线索，成员与自定义入口须交叉核对。',
};

if (values.summary) printSuites(report, values.summary === 'zh');
else if (values.compact) console.log(JSON.stringify(compact(report)));
else console.log(JSON.stringify(report, null, 2));

// Project the same inspection. Evaluate candidates before limiting any evidence.
function compact(data) {
  const omitted = {};
  function take(key, items, max = 8) {
    if (items.length > max) omitted[key] = items.length - max;
    return items.slice(0, max);
  }
  const e = data.evidence;
  const included = data.members.filter((m) => m.kind !== 'other');
  let candidates;
  try {
    candidates = { dependencies: take('candidates', dependencyChanges(data)) };
  } catch (err) {
    candidates = {
      review: data.problems.length ? 'Incomplete inspection, see problems' : err.message,
    };
  }
  const suites = take('e2eSuites', data.e2eSuites).map((s, i) => ({
    config: s.config,
    scope: s.scope,
    files: s.testFileCount,
    scripts: take('scripts.' + i, s.scripts, 4),
    review: s.review,
    forbidOnly: s.forbidOnly,
    typescriptUnmatched: s.typescript.unmatchedCount,
    eslintUnmatched: s.eslint.unmatchedCount,
    eslintIssues: take('eslintIssues.' + i, s.eslint.issues, 2),
    nxTargets: take('nxTargets.' + i, s.nxTargets, 3),
    ciRuns: take('ciRuns.' + i, s.ciRuns, 3),
  }));
  return {
    source: 'inspect.mjs',
    revision: data.revision,
    validation: data.validation,
    layout: data.layout,
    root: data.root,
    gitState: data.gitState,
    head: data.head,
    members: take('members', included).map((m) => m.path),
    directives: take('directives', data.directives),
    platform: take('platform', data.platform),
    records: take('records', e.records),
    recordConflict: e.recordConflict,
    knowledge: e.knowledge,
    declarations: {
      packageManager: e.packageManager,
      hasLock: e.hasLock,
      engineStrict: e.engineStrict,
      devRuntime: e.devRuntime,
      preCommit: e.preCommit,
      commitMsg: e.commitMsg,
      installs: take('installs', e.installs),
    },
    declaredTools: [...new Set(included.flatMap((m) => Object.keys(m.tools)))],
    toolReview: data.toolReview,
    runtimeDependencies: take('runtimeDependencies', data.runtimeDependencies).map((a, i) => ({
      path: a.path,
      missing: take('missing.' + i, a.missing),
    })),
    candidates,
    e2eSuites: suites,
    unmatchedE2E: data.unmatchedE2E,
    nxReview: take('nxReview', data.nxReview),
    hints: take(
      'hints',
      data.hints.filter((h) => !h.startsWith('核对依赖 ')),
    ),
    problems: take('problems', data.problems),
    omitted,
  };
}

function printSuites(data, zh) {
  const list = (items) => items.join(', ') || '—';
  const coverage = (item) =>
    list(item.configs) +
    (item.unmatchedCount
      ? ' (' +
        item.unmatchedCount +
        (zh ? ' 个未匹配文件，例 ' : ' unmatched, e.g. ') +
        list(item.unmatched) +
        ')'
      : '');
  console.log(zh ? '静态诊断 · 未执行项目命令' : 'Static inspection · no project commands run');
  console.log('Git', data.gitState.status);
  console.log(
    zh
      ? '来源 inspect.mjs · 声明和配置仅供核对，不能证明行为通过或失败'
      : 'Source: inspect.mjs · Declarations and configuration do not establish pass or fail',
  );
  for (const member of data.members) {
    const declared = Object.keys(member.tools);
    if (member.kind !== 'other' && declared.length)
      console.log(
        posix.join(member.path, 'package.json'),
        zh ? '识别到的声明' : 'Recognized declarations',
        list(declared),
      );
  }
  if (data.toolReview.length)
    console.log(
      zh ? '根与成员清单未见声明，待核对' : 'No declaration seen in root or members, review',
      list(data.toolReview),
    );
  for (const app of data.runtimeDependencies)
    console.log(
      posix.join(app.path, 'package.json'),
      zh ? '待核对的运行依赖' : 'Missing runtime declarations',
      list(app.missing),
    );
  const knowledge = data.evidence.knowledge;
  if (knowledge.status !== 'absent')
    console.log(
      zh ? '知识标识' : 'Knowledge identity',
      knowledge.status,
      knowledge.primaryProject ?? '',
      knowledge.repository ?? '',
    );
  if (data.evidence.recordConflict)
    console.log(
      zh ? '规范版本冲突' : 'Conflicting standards records',
      list(data.evidence.records.map((r) => r.path + '@' + r.version)),
    );
  for (const item of data.nxReview)
    console.log(zh ? 'Nx 待核对' : 'Review Nx', item.project ?? '', item.target ?? '', item.reason);
  for (const suite of data.e2eSuites) {
    const label = zh
      ? { project: '正式', auxiliary: '辅助', unresolved: '待核对' }[suite.scope]
      : suite.scope;
    console.log('\n[' + label + '] ' + suite.config);
    console.log(
      '  ' + (zh ? '文件' : 'Files') + ' (' + suite.testFileCount + ')  ' + list(suite.examples),
    );
    console.log(
      '  ' + (zh ? '脚本' : 'Scripts') + '  ' + list(suite.scripts) + '    CI  ' + list(suite.ci),
    );
    console.log('  TypeScript  ' + coverage(suite.typescript));
    console.log('  ESLint  ' + coverage(suite.eslint));
    for (const issue of suite.eslint.issues)
      console.log('  playwright/no-focused-test', issue.severity, issue.file, issue.config);
    console.log('  forbidOnly  ' + suite.forbidOnly);
    for (const run of suite.ciRuns)
      console.log(
        zh ? '  独占限制' : '  Focus guard',
        run.file + ':' + run.line,
        run.script ?? 'playwright',
        run.protection,
      );
    for (const target of suite.nxTargets)
      console.log(
        '  Nx  ' + target.project + ':' + target.target,
        target.source,
        'cwd=' + target.cwd,
        target.ci ?? '',
      );
    console.log('  ' + (zh ? '待核对' : 'Review') + '  ' + list(suite.review));
  }
  console.log(
    '\n' +
      (zh ? '未匹配套件的文件' : 'Unclaimed files') +
      ' (' +
      data.unmatchedE2E.count +
      ')  ' +
      list(data.unmatchedE2E.examples),
  );
  for (const problem of data.problems) console.log('! ' + problem);
}
