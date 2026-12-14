import { matchesGlob, posix } from 'node:path';

import { nxCommands } from './nx.mjs';

// All paths are relative to the repository. Resolve against the inventory, never the filesystem.
const at = (dir, path) => posix.join(dir, path);
const from = (dir, path) => posix.relative(dir, path);
const inside = (path) => path !== '..' && !path.startsWith('../');
const tsFile = (path) => /\.[cm]?tsx?$/.test(path);
const configName = /(?:^|\/)playwright(?:[.-][\w.-]+)?\.config(?:\.[\w-]+)?\.[cm]?[jt]s$/i;
const literal = /"([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)'/g;
function uncomment(text) {
  return text.replace(
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (token) => (token.startsWith('/') ? ' ' : token),
  );
}

// Accept only literal strings or arrays. A computed value is different from a missing key.
function setting(text, key) {
  const pattern = new RegExp('(?:^|[,{])\\s*["\\x27]?' + key + '["\\x27]?\\s*:\\s*', 'gm');
  const match = pattern.exec(text);
  if (!match) return undefined;
  if (pattern.test(text)) return null;
  const value = text.slice(match.index + match[0].length);
  const raw = value.match(/^(\[[^\]]*\]|"[^"]*"|'[^']*')\s*(?=[,}])/)?.[1];
  if (!raw || raw.replace(literal, '').replace(/[[\],\s]/g, '')) return null;
  return [...raw.matchAll(literal)].map((m) => m[1] ?? m[2]);
}

function glob(path, pattern) {
  if (typeof pattern !== 'string' || !inside(path)) return false;
  const g = pattern.replace(/^\.\//, '');
  return matchesGlob(path, g);
}

function typeProjects(configs, commands, read) {
  const candidates = new Set(configs.filter((p) => /(?:^|\/)tsconfig[^/]*\.json$/i.test(p)));
  const projects = new Map();
  const seen = new Set();
  function visit(path, build) {
    if (!path.endsWith('.json')) path = at(path, 'tsconfig.json');
    if (!candidates.has(path) || seen.has(path + build)) return;
    seen.add(path + build);
    let data;
    try {
      data = JSON.parse(uncomment(read(path)).replace(/,(\s*[}\]])/g, '$1'));
    } catch {
      return;
    }
    if (!data || typeof data !== 'object') return;
    const dir = posix.dirname(path);
    const list = (x) => (Array.isArray(x) ? x.filter((y) => typeof y === 'string') : []);
    const files = list(data.files);
    const include = list(data.include ?? (data.files || data.extends ? [] : ['**/*']));
    const exclude = list(data.exclude);
    const covers = (file, g) =>
      glob(file, g) || (!/[.*?]/.test(posix.basename(g)) && glob(file, g + '/**/*'));
    projects.set(path, (file) => {
      const p = from(dir, file);
      return (
        files.some((f) => at(dir, f) === file) ||
        (include.some((g) => covers(p, g)) && !exclude.some((g) => covers(p, g)))
      );
    });
    if (build && Array.isArray(data.references)) {
      for (const ref of data.references)
        if (typeof ref?.path === 'string') visit(at(dir, ref.path), true);
    }
  }
  for (const { dir, cmd } of commands) {
    const args = cmd.match(/^(?:(?:pnpm|npx|yarn)(?: exec)?\s+)?(?:vue-)?tsc\b(.*)/)?.[1];
    if (
      args === undefined ||
      /(?:^|\s)(?:--(?:version|help|showConfig|listFilesOnly|noCheck|dry|clean)|-v|-h)(?=\s|$)/.test(
        args,
      )
    )
      continue;
    const build = /(?:^|\s)(?:--build|-b)(?=\s|$)/.test(args);
    const option = args.match(/(?:^|\s)(?:--project|-p|--build|-b)(?:=|\s+)(?!-)([^\s]+)/)?.[1];
    visit(at(dir, option?.replace(/^['"]|['"]$/g, '') || '.'), build);
  }
  return projects;
}

function focusedSeverity(block) {
  const rules = [...block.matchAll(/['"]playwright\/no-focused-test['"]\s*:\s*/g)];
  if (!rules.length) {
    if (
      /playwright\w*\.configs(?:\.recommended|\[['"](?:flat\/)?recommended['"]\])|plugin:playwright\/recommended/i.test(
        block,
      )
    )
      return 'error';
    return null;
  }
  if (rules.length > 1) return 'unknown';
  const rule = rules[0];
  const value = block.slice(rule.index + rule[0].length);
  const match = value.match(/^(?:\[\s*)?(?:['"](off|warn|error)['"]|([012]))\s*(?=[,\]}])/);
  if (!match) return 'unknown';
  return match[1] ?? ['off', 'warn', 'error'][match[2]];
}

// Keep nested rules in their owning flat config. Later matching objects override
// earlier ones. No project JS is evaluated, even for computed severities.
function lintProjects(configs, read) {
  const projects = new Map();
  for (const path of configs.filter((p) => /(?:^|\/)eslint\.config\.[cm]?[jt]s$/.test(p))) {
    const text = uncomment(read(path));
    const blocks = [];
    const excluded = [...text.matchAll(/\bglobalIgnores\(\s*(\[[^\]]*\])/g)].flatMap(
      (m) => setting('{ignores:' + m[1] + '}', 'ignores') ?? [],
    );
    const stack = [];
    for (const token of text.matchAll(
      /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|[{}]/g,
    )) {
      if (token[0] === '{') stack.push(token.index);
      if (token[0] !== '}' || !stack.length) continue;
      const start = stack.pop();
      if (stack.length) continue;
      const block = text.slice(start, token.index + 1);
      const files = setting(block, 'files');
      const ignores = setting(block, 'ignores');
      if (ignores && /^\{\s*['"]?ignores['"]?\s*:\s*\[[^\]]*\]\s*,?\s*\}$/.test(block))
        excluded.push(...ignores);
      const severity = focusedSeverity(block);
      if (severity) blocks.push({ files, ignores, severity });
    }
    if (blocks.length)
      projects.set(path, (file) => {
        const p = from(posix.dirname(path), file);
        if (!inside(p) || excluded.some((g) => glob(p, g))) return;
        let effective;
        for (const { files, ignores, severity } of blocks) {
          if (files && !files.some((g) => glob(p, g))) continue;
          if (ignores?.some((g) => glob(p, g))) continue;
          effective = files === null || ignores === null ? 'unknown' : severity;
        }
        return effective;
      });
  }
  return projects;
}

function coverage(files, projects, issues) {
  const configs = new Set();
  const missing = files.filter((file) => {
    let matched = false;
    for (const [path, covers] of projects) {
      const result = covers(file);
      if (!result) continue;
      if (issues && result !== 'error') {
        if (issues.length < 3) issues.push({ file, config: path, severity: result });
        continue;
      }
      configs.add(path);
      matched = true;
    }
    return !matched;
  });
  return { configs: [...configs], unmatchedCount: missing.length, unmatched: missing.slice(0, 3) };
}

function cliGuard(cmd) {
  return /(?:^|\s)--forbid-only(?:\s|$)/.test(cmd.split(/\s--\s/, 1)[0]);
}

function entries(packages, platform, read) {
  const commands = [];
  const filtered = (name) => packages.find((pkg) => pkg.name === name || './' + pkg.dir === name);
  const add = (dir, body, script, origin = {}) => {
    if (typeof body !== 'string') return;
    const id = script && dir !== '.' ? dir + ':' + script : script;
    const pieces = body.split(/&&|\|\||[;\n]/);
    for (const [i, piece] of pieces.entries()) {
      const cmd = piece.trim().replace(/^(\w+=\S+\s+)+/, '');
      const call = {
        ...origin,
        script: id,
        forwarded: origin.forwarded && i === pieces.length - 1,
      };
      const exec = cmd.match(/^pnpm\s+--filter(?:=|\s+)(\S+)\s+exec\s+(.+)$/);
      if (exec) {
        const pkg = filtered(exec[1]);
        if (pkg) commands.push({ ...call, dir: pkg.dir, cmd: exec[2] });
      } else if (cmd) commands.push({ ...call, dir, cmd });
    }
  };
  for (const file of platform) {
    let lineNumber = 0;
    // Keep step-level working directories separate, regardless of YAML key order.
    for (const step of read(file).split(/\r?\n(?=[ \t]*-[ \t]+)/)) {
      const cwd = step.match(/^[ \t]*(?:-\s*)?working-directory:\s*([^#\r\n]+)/m)?.[1];
      const dir = cwd ? posix.normalize(cwd.trim().replace(/^['"]|['"]$/g, '')) : '.';
      for (const line of step.split(/\r?\n/)) {
        lineNumber++;
        const body = line.match(
          /^\s*(?:-\s*)?(?:run:\s*)?((?:pnpm|npm|yarn|npx|nx|playwright|bun)\s+.*)$/,
        )?.[1];
        if (body) add(dir, body.replace(/\s+#.*$/, ''), undefined, { ci: file, line: lineNumber });
      }
    }
  }
  // Only seed known root gates and explicit CI calls. Other scripts are inventoried below.
  const root = packages.find((p) => p.dir === '.');
  for (const name of ['check', 'type-check', 'typecheck', 'check:types', 'ci:types']) {
    if (root?.scripts[name]) add('.', root.scripts[name], name, { gate: name });
  }
  // Follow aliases without running them. A workflow can call one script both with and
  // without --forbid-only. Do not merge those two paths when breaking alias cycles.
  const visited = new Set();
  for (const { dir, cmd, ci, line, gate, forwarded } of commands) {
    const task = cmd.match(
      /^(pnpm|npm|yarn|bun)\s+(?:--filter(?:=|\s+)(\S+)\s+)?(?:run\s+)?([\w:.-]+)(?:\s|$)/,
    );
    if (!task) continue;
    const [, manager, filter, name] = task;
    const pkg = filter ? filtered(filter) : packages.find((p) => p.dir === dir);
    if (!pkg || !Object.hasOwn(pkg.scripts, name)) continue;
    const args = manager === 'npm' ? cmd.split(/\s--\s/)[1] : cmd;
    const passGuard = !!(ci && args && (forwarded || cliGuard(args)));
    const id = JSON.stringify([ci, line, gate, pkg.dir, name, passGuard]);
    if (visited.has(id)) continue;
    visited.add(id);
    add(pkg.dir, pkg.scripts[name], name, { ci, line, gate, forwarded: passGuard });
  }
  const checks = commands.slice();
  // Keep uncalled test entry points visible without crediting them as type checks.
  for (const pkg of packages)
    for (const [name, body] of Object.entries(pkg.scripts)) add(pkg.dir, body, name);
  return { commands, checks };
}

function runner({ cmd, dir }) {
  if (!/^(?:(?:pnpm|npx|yarn|bunx)(?: exec)?\s+)?playwright\s+test\b/.test(cmd)) return null;
  const arg = cmd.match(/(?:^|\s)(?:--config|-c)(?:=|\s+)(?:"([^"]+)"|'([^']+)'|(\S+))/);
  if (arg) return at(dir, arg[1] || arg[2] || arg[3]);
  return at(dir, 'playwright.config');
}

function onlyMode(text) {
  const expr = text
    .match(/(?:^|[,{])\s*['"]?forbidOnly['"]?\s*:\s*([^,}]+)/m)?.[1]
    ?.replace(/\s/g, '');
  if (expr === 'true' || expr === 'false') return expr;
  if (/^(?:!!process\.env\.CI|Boolean\(process\.env\.CI\)|process\.env\.CI)$/.test(expr))
    return 'ci';
  return expr ? 'unknown' : 'not-found';
}

const labels = {
  testDir: '测试目录',
  testMatch: '匹配与排除规则',
  tests: '实际用例',
  script: '执行入口',
  nxTarget: 'Nx 推断工作目录',
  typescript: 'TypeScript 项目引用或检查范围',
  eslint: 'ESLint Playwright 规则范围',
  forbidOnly: 'CI 禁止独占用例 (forbidOnly)',
  ci: 'CI 调用',
};

export function playwright({
  configs,
  packages,
  members,
  sources,
  tests,
  platform,
  read,
  hints,
  definitions = [],
  plugins = [],
}) {
  const { commands, checks } = entries(packages, platform, read);
  const nx = nxCommands(
    commands,
    definitions,
    plugins,
    sources.filter((p) => configName.test(p)),
  );
  commands.push(...nx.resolved);
  const runners = commands.map((c) => ({ ...c, path: runner(c) })).filter((c) => c.path);
  const explicit = new Set(runners.map((c) => c.path));
  const paths = sources.filter((p) => configName.test(p) || explicit.has(p));
  const types = typeProjects(configs, checks, read);
  const lint = lintProjects(configs, read);
  const claimed = new Set();
  const suites = paths.map((config) => {
    const text = uncomment(read(config));
    const review = [];
    const dirs = setting(text, 'testDir');
    const match = setting(text, 'testMatch');
    const ignore = setting(text, 'testIgnore');
    const dir = posix.dirname(config);
    const literalConfig =
      /(?:defineConfig\s*\(\s*|export\s+default\s+|module\.exports\s*=\s*)\{/.test(text);
    let testDir = null;
    if (dirs?.length === 1) testDir = at(dir, dirs[0]);
    else if (dirs === undefined && literalConfig && !/\btestDir\b/.test(text)) testDir = dir;
    if (!testDir || !inside(testDir)) review.push('testDir');
    if (
      match === null ||
      ignore === null ||
      (match === undefined && /\btestMatch\b/.test(text)) ||
      (ignore === undefined && /\btestIgnore\b/.test(text))
    )
      review.push('testMatch');
    const files = review.length
      ? []
      : (match ? sources : tests).filter((file) => {
          const p = from(testDir, file);
          const fits = (g) => glob(p, g) || (!g.includes('/') && glob(posix.basename(p), g));
          return inside(p) && (!match || match.some(fits)) && !ignore?.some(fits);
        });
    for (const file of files) claimed.add(file);
    if (!review.length && !files.length) review.push('tests');
    const runs = runners.filter(
      (c) => c.path === config || c.path === config.replace(/\.[cm]?[jt]s$/, ''),
    );
    const detached = members.some((m) => m.kind === 'other' && config.startsWith(m.path + '/'));
    const pendingNx = nx.review.some((item) => item.source && posix.dirname(item.source) === dir);
    const scope =
      !runs.length && pendingNx
        ? 'unresolved'
        : !runs.length && (detached || /^(?:docs|examples|samples)\//.test(config))
          ? 'auxiliary'
          : 'project';
    const scripts = [...new Set(runs.map((c) => c.script).filter(Boolean))];
    const ci = [...new Set(runs.map((c) => c.ci).filter(Boolean))];
    const nxTargets = runs
      .flatMap((c) => (c.nx ? [c.nx] : []))
      .filter(
        (t, i, all) =>
          !all.some(
            (other, j) =>
              other.project === t.project &&
              other.target === t.target &&
              other.cwd === t.cwd &&
              ((other.ci && !t.ci) || (other.ci === t.ci && j < i)),
          ),
      );
    const forbidOnly = onlyMode(text);
    const byConfig = ['true', 'ci'].includes(forbidOnly);
    const ciRuns = runs
      .filter((run) => run.ci)
      .map((run) => ({
        file: run.ci,
        line: run.line,
        script: run.script,
        protection:
          run.forwarded || cliGuard(run.cmd)
            ? 'cli'
            : byConfig
              ? 'config'
              : forbidOnly === 'unknown'
                ? 'unknown'
                : 'missing',
      }))
      .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
    const typescript = coverage(files.filter(tsFile), types);
    const issues = [];
    const eslint = { ...coverage(files, lint, issues), issues };
    if (!runs.length) review.push('script');
    if (pendingNx || nxTargets.some((t) => t.inferred)) review.push('nxTarget');
    if (typescript.unmatchedCount) review.push('typescript');
    if (eslint.unmatchedCount || issues.length) review.push('eslint');
    if (
      (!ciRuns.length && !byConfig) ||
      ciRuns.some((call) => ['unknown', 'missing'].includes(call.protection))
    )
      review.push('forbidOnly');
    if (!ci.length) review.push('ci');
    if (scope === 'project' && review.length)
      hints.push('核对 ' + config + '：' + review.map((k) => labels[k]).join('、'));
    return {
      config,
      scope,
      testDir,
      testFileCount: files.length,
      examples: files.slice(0, 3),
      scripts,
      nxTargets,
      ci,
      ciRuns,
      forbidOnly,
      typescript,
      eslint,
      review,
    };
  });
  const rest = sources.filter(
    (p) =>
      /(?:^|\/)(?:e2e|playwright)\/.*\.(?:test|spec|pw|e2e)\.[cm]?[jt]sx?$/i.test(p) &&
      !claimed.has(p),
  );
  if (rest.length)
    hints.push('核对未匹配到静态 Playwright 配置的 E2E 用例：' + rest.slice(0, 3).join('、'));
  for (const runner of runners) {
    if (
      runner.nx &&
      !paths.some((p) => p === runner.path || p.replace(/\.[cm]?[jt]s$/, '') === runner.path)
    )
      nx.review.push({ ...runner.nx, reason: 'unresolved-config' });
  }
  return {
    e2eSuites: suites,
    unmatchedE2E: { count: rest.length, examples: rest.slice(0, 3) },
    nxReview: nx.review,
  };
}
