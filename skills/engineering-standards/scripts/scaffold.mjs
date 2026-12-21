import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  readdirSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  lstatSync,
} from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { parseArgs } from 'node:util';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    layout: { type: 'string', default: 'single' },
    repository: { type: 'string' },
    name: { type: 'string' },
    'official-skills': { type: 'string' },
    'dry-run': { type: 'boolean' },
  },
});
const [target] = positionals;
const { layout } = values;
if (positionals.length !== 1 || !['single', 'workspace', 'nx'].includes(layout))
  throw Error(
    'scaffold.mjs <empty-dir> --layout single|workspace|nx [--name project] [--repository owner/repo] [--official-skills dir] [--dry-run]',
  );
const root = resolve(target),
  name = values.name || basename(root).toLowerCase();
if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(name))
  throw Error('Use --name with a lowercase project identifier');
if (
  existsSync(root) &&
  (lstatSync(root).isSymbolicLink() || readdirSync(root).some((x) => x !== '.git'))
)
  throw Error('Refusing non-empty or linked target. Inspect and merge existing projects instead.');
const assets = resolve(import.meta.dirname, '../assets');
const memory = resolve(import.meta.dirname, '../../basic-memory-setup/assets/vue-baseline');
const multi = layout !== 'single',
  nx = layout === 'nx',
  app = multi ? 'apps/web/' : '';
const files = new Map();
const read = (p) => readFileSync(p, 'utf8');
// Source checkouts and installed Skills share the version declaration checked by the packager.
const revision = read(resolve(import.meta.dirname, '../SKILL.md')).match(
  /^版本 (\d+\.\d+\.\d+)，依据 Plumbline 工程规范 (v\d+\.\d+(?:\.\d+)?)。/m,
);
if (!revision) throw Error('Invalid or missing Skill and standards versions in SKILL.md');
const [, skillVersion, standardsVersion] = revision;

function json(file, value) {
  files.set(file, JSON.stringify(value, null, 2) + '\n');
}
function templates(section, base = '') {
  const dir = join(assets, section);
  for (const file of readdirSync(dir, { recursive: true })) {
    if (!file.endsWith('.tpl')) continue;
    const dest = base + file.replaceAll('\\', '/').slice(0, -4);
    let content = read(join(dir, file));
    if (dest === 'README.md')
      content = content
        .replace('PROJECT_NAME', name)
        .replace('STANDARDS_VERSION', standardsVersion)
        .replace('SKILL_VERSION', skillVersion)
        .replace('(docs/project-knowledge.md.tpl)', '(docs/project-knowledge.md)')
        .replace('(../NOTICE.md)', '(THIRD_PARTY_NOTICES.md)');
    files.set(dest, content);
  }
}
templates('common');
let notice = read(join(assets, 'NOTICE.md'));
const official = values['official-skills'];
if (official !== undefined) {
  const hashes = JSON.parse(read(join(assets, 'official.json')));
  for (const [key, digest] of Object.entries(hashes)) {
    const source = join(official, key);
    if (!official || !existsSync(source) || !lstatSync(source).isFile())
      throw Error('Missing official Skill file: ' + key);
    const text = read(source).replaceAll('\r\n', '\n');
    if (createHash('sha256').update(text).digest('hex') !== digest)
      throw Error('Official Skill differs from the pinned version: ' + key);
    files.set('.agents/skills/' + key, text);
  }
  notice +=
    '\n本项目另行导入 [Basic Machines 官方技能](https://github.com/basicmachines-co/basic-memory/tree/1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356/plugins/codex/skills)。' +
    '位于 `.agents/skills/` 下的 bm-orient、bm-decide、bm-writing、bm-remember、bm-checkpoint ' +
    '保留固定版本的正文、元数据、图标与各目录 LICENSE，适用 AGPL-3.0-or-later。\n';
}
templates('vue-vite', app);
if (multi) templates('workspace');
if (nx) templates('nx');
const deps = JSON.parse(read(join(assets, 'common/dev.json')));
if (nx) deps.nx = '24.1.1';
// Keep exceptions local to the parents whose declared ranges exclude a fix.
const policy = 'pnpm-workspace.yaml';
files.set(
  policy,
  files.get(policy).trimEnd() +
    '\n# Recheck these security exceptions when upgrading the parent packages.\noverrides:\n' +
    "  'js-beautify@2.0.3>glob': 14.0.7\n" +
    "  'editorconfig@3.0.2>minimatch': 11.0.13\n" +
    (nx ? "  'nx@24.1.1>minimatch': 11.0.13\n" : ''),
);
const toolchain = {
  engines: { node: '>=24.21.0 <25', pnpm: '12.4.2' },
  packageManager: 'pnpm@12.4.2',
  devEngines: { runtime: { name: 'node', version: '>=24.21.0 <25', onFail: 'error' } },
};
const commands = {
  dev: 'vite',
  preview: 'vite preview',
  bundle: 'vite build',
  types: 'vue-tsc --noEmit -p tsconfig.app.json',
};
const scripts = {
  ...commands,
  'type-check': 'tsc --noEmit -p tsconfig.json && pnpm run types',
  build: 'pnpm run type-check && pnpm run bundle',
  'ci:format': 'oxfmt --check',
  format: 'oxfmt',
  'ci:lint': 'oxlint . && eslint . && stylelint "**/*.{css,vue}"',
  'test:unit': 'vitest run',
  'test:e2e': 'pnpm run build && playwright test --project=chromium',
  check: 'pnpm run ci:format && pnpm run ci:lint && pnpm run test:unit && pnpm run build',
  'hooks:install': 'lefthook install',
};
for (const verb of ['setup', 'doctor', 'cli', 'check', 'find'])
  scripts['knowledge:' + verb] =
    'node scripts/knowledge' + (['check', 'find'].includes(verb) ? '-review' : '') + '.mjs ' + verb;
const runtime = { vue: '3.5.43' };
if (multi) {
  for (const key of Object.keys(commands))
    scripts[key] = 'pnpm --filter @' + name + '/web run ' + key;
  if (nx) scripts.bundle = 'nx run @' + name + '/web:bundle';
  const devDependencies = Object.fromEntries(
    ['@vitejs/plugin-vue', '@vue/tsconfig', 'typescript', 'vite', 'vitest', 'vue-tsc'].map((k) => [
      k,
      deps[k],
    ]),
  );
  json(app + 'package.json', {
    name: '@' + name + '/web',
    private: true,
    type: 'module',
    scripts: commands,
    dependencies: runtime,
    devDependencies,
  });
  json(app + 'tsconfig.json', { extends: './tsconfig.app.json' });
  files.set(
    'README.md',
    files.get('README.md') +
      '\nWeb 包位于 apps/web，根目录执行检查与 Git hooks。' +
      (nx
        ? 'Nx 编排 bundle，改动缓存输入后运行 pnpm exec nx reset 并验证重建。'
        : '根任务通过 pnpm --filter 调用应用。') +
      '\n',
  );
} else {
  const config = JSON.parse(files.get('tsconfig.json'));
  scripts['type-check'] = 'vue-tsc --noEmit -p tsconfig.json && pnpm run types';
  config.include.push('src/**/*.ts', 'src/**/*.vue');
  config.compilerOptions.types.push('vite/client');
  json('tsconfig.json', config);
}
json('package.json', {
  name,
  version: '0.0.0',
  private: true,
  type: 'module',
  ...toolchain,
  scripts,
  dependencies: multi ? {} : runtime,
  devDependencies: deps,
});
const settings = JSON.parse(read(join(memory, 'basic-memory.json')));
settings.basicMemory.primaryProject = name;
settings.basicMemory.repository = values.repository || 'local/' + name;
if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(settings.basicMemory.repository))
  throw Error('Expected owner/repository');
json('.codex/basic-memory.json', settings);
for (const [from, to] of Object.entries({
  'codex-hooks.json': '.codex/hooks.json',
  'codex-config.toml': '.codex/config.toml',
  'project-knowledge.skill.md': '.agents/skills/project-knowledge/SKILL.md',
  'knowledge.mjs': 'scripts/knowledge.mjs',
  'knowledge-review.mjs': 'scripts/knowledge-review.mjs',
  'knowledge.test.ts': 'tests/knowledge.test.ts',
  'knowledge-review.test.ts': 'tests/knowledge-review.test.ts',
})) {
  files.set(
    to,
    read(join(memory, from))
      .replaceAll('VUE_BASELINE_MEMORY_CACHE', 'PROJECT_MEMORY_CACHE')
      .replaceAll('vue-baseline-memory', 'project-memory')
      .replaceAll('vue-baseline-doctor', 'project-doctor'),
  );
}
const date = new Date().toISOString().slice(0, 10);
for (const file of ['LICENSE', 'coding-session.md', 'decision.md', 'task.md']) {
  let body = read(join(memory, 'schemas', file));
  if (file.endsWith('.md')) {
    const header = body.match(/^---\r?\n([\s\S]*?)^---\r?$/m);
    const fields = header?.[1].match(/^permalink:[^\r\n]*/gm) ?? [];
    const suffix = '/schemas/' + basename(file, '.md');
    if (fields.length !== 1 || !fields[0].endsWith(suffix))
      throw Error('Unexpected schema permalink: ' + file);
    if (!body.includes('License: LICENSE in this directory.'))
      throw Error('Missing schema notice: ' + file);
    body = body
      .replace(fields[0], 'permalink: ' + name + suffix)
      .replace(
        'License: LICENSE',
        date + ': Plumbline set the project permalink.\nLicense: LICENSE',
      );
  }
  files.set('docs/knowledge/schemas/' + file, body);
}
files.set('THIRD_PARTY_NOTICES.md', notice);
if (!values['dry-run']) {
  mkdirSync(root, { recursive: true });
  if (!existsSync(join(root, '.git'))) execFileSync('git', ['init', '-q', '-b', 'main', root]);
  for (const [file, body] of files) {
    const dest = join(root, file);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, body, { flag: 'wx' });
  }
}
console.log(
  JSON.stringify({
    root,
    layout,
    files: files.size,
    dryRun: !!values['dry-run'],
    status: values['dry-run'] ? 'planned' : 'generated',
    skillVersion,
    standardsVersion,
    application: app.slice(0, -1) || '.',
    identity: { primaryProject: name, repository: settings.basicMemory.repository },
    customize: [
      app + 'src/App.vue',
      app + 'src/count.ts',
      app + 'src/__tests__/count.test.ts',
      'e2e/smoke.spec.ts',
      'README.md',
      'AGENTS.md',
    ],
    review: [
      '.github/workflows/ci.yml',
      '.codex/config.toml',
      '.codex/hooks.json',
      'THIRD_PARTY_NOTICES.md',
    ],
    schemas: [...files.keys()].filter(
      (p) => p.startsWith('docs/knowledge/schemas/') && p.endsWith('.md'),
    ),
    scripts: Object.keys(scripts),
    validation: 'not-run',
    officialSkills: official ? 'imported into plan' : 'optional, not included',
    next: [
      'pnpm install',
      'pnpm format',
      'pnpm hooks:install',
      'pnpm check',
      'pnpm test:e2e',
      'pnpm knowledge:setup',
      'pnpm knowledge:doctor',
    ],
  }),
);
