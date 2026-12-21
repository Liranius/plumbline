"""Offline tests in a separate skill home. No dependency install or external repo."""
from contextlib import redirect_stdout
from io import StringIO
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile, ZIP_STORED
import bundle


class SnapshotTests(unittest.TestCase):
    def test_unreviewed_changes_fail_without_refreshing_the_snapshot(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(bundle, 'HERE', Path(tmp)):
            snapshot = Path(tmp)/'sources.json'
            reviewed = bundle.sources()
            reviewed['frontend/Vue适配.md']['sha256'] = '0' * 64
            snapshot.write_text(json.dumps(reviewed), encoding='utf-8')
            before = snapshot.read_bytes()
            with self.assertRaisesRegex(ValueError, 'Vue适配.md.*vue-vite'):
                bundle.check_sources()
            self.assertEqual(snapshot.read_bytes(), before)

    def test_removed_coverage_requires_review(self):
        coverage = bundle.COVERAGE.copy()
        del coverage['monorepo/工程规范.md']
        with patch.object(bundle, 'COVERAGE', coverage):
            with self.assertRaisesRegex(ValueError, 'monorepo/工程规范.md'):
                bundle.check_sources()


    def test_mapping_omissions_duplicates_and_semantic_change(self):
        path = bundle.ROOT / bundle.MAPPING
        original = path.read_text(encoding='utf-8')
        row = next(line for line in original.splitlines() if line.startswith('| ['))
        real = Path.read_text
        for replacement in ('', row + '\n' + row, row.replace('必选', '按需')):
            with self.subTest(text=replacement[:15]):
                def altered(item, *args, **kwargs):
                    if item == path:
                        return original.replace(row, replacement)
                    return real(item, *args, **kwargs)

                with patch.object(Path, 'read_text', altered), self.assertRaises(ValueError):
                    bundle.check_sources()

    def test_reviewed_sources_and_skill_bytes_are_checked_independently(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(bundle, 'HERE', Path(tmp)):
            (Path(tmp) / 'sources.json').write_bytes(bundle.encode(bundle.sources()))
            files = bundle.collect()
            files['engineering-standards/scripts/scaffold.mjs'] += b'changed'
            (Path(tmp) / 'skills.json').write_bytes(bundle.encode(bundle.hashes(files)))
            with self.assertRaisesRegex(ValueError, 'scaffold.mjs'):
                bundle.build(Path(tmp) / 'stale.zip')
            self.assertFalse((Path(tmp) / 'stale.zip').exists())


class SkillTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(StringIO()):
            archive = Path(tmp) / 'skills.zip'
            bundle.build(archive)
            cls.payload = archive.read_bytes()

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        # The installer resolves its destination before renaming. Match that path
        # even when Windows supplies an 8.3 alias such as RUNNER~1 for TEMP.
        self.base = Path(tmp.name).resolve()
        self.dest = self.base/'personal skills'
        self.archive = self.base/'skills.zip'
        with redirect_stdout(StringIO()):
            self.archive.write_bytes(self.payload)
            self.files = bundle.verify(self.archive)
            bundle.install(self.files,self.dest)
        self.scripts = self.dest/bundle.NAMES[0]/'scripts'

    def node(self, name, *args, ok=True, env=None):
        p = subprocess.run(['node',self.scripts/(name+'.mjs'),*args],cwd=self.base,
                           encoding='utf-8',capture_output=True,timeout=40,env=env)
        self.assertEqual(p.returncode == 0,ok,p.stderr)
        return p.stdout

    def test_scaffold_and_inspect(self):
        for layout in ('single','workspace','nx'):
            with self.subTest(layout=layout):
                root = self.base/layout
                plan = json.loads(self.node('scaffold',root,'--layout',layout,'--dry-run'))
                self.assertEqual(plan['status'], 'planned')
                self.assertFalse(root.exists())
                generated = json.loads(self.node('scaffold',root,'--layout',layout))
                self.assertEqual(generated, dict(plan, dryRun=False, status='generated'))
                before = bundle.tree(root)
                self.assertEqual(generated['validation'], 'not-run')
                self.assertEqual(generated['files'], sum(not key.startswith('.git/') for key in before))
                self.assertEqual(generated['application'], '.' if layout == 'single' else 'apps/web')
                self.assertEqual(generated['skillVersion'], bundle.VERSION)
                packages = ['package.json'] if layout == 'single' else ['package.json', 'apps/web/package.json']
                for manifest in packages:
                    versions = json.loads(before[manifest])['devDependencies']
                    self.assertEqual(versions['vite'], '8.3.8')
                    self.assertEqual(versions['vitest'], '4.1.12')
                tools = json.loads(before['package.json'])['devDependencies']
                self.assertEqual(tools['eslint'], '10.15.0')
                self.assertEqual(tools.get('nx'), '24.1.1' if layout == 'nx' else None)
                policy = before['pnpm-workspace.yaml'].decode()
                self.assertEqual(policy.count('overrides:'), 1)
                expected = ["  'js-beautify@2.0.3>glob': 14.0.7",
                            "  'editorconfig@3.0.2>minimatch': 11.0.13"]
                if layout == 'nx':
                    expected.append("  'nx@24.1.1>minimatch': 11.0.13")
                self.assertEqual(policy.split('overrides:\n')[1].splitlines(), expected)
                self.assertEqual(generated['standardsVersion'], bundle.SPEC)
                self.assertEqual(generated['identity'], {'primaryProject': layout, 'repository':'local/'+layout})
                self.assertEqual(len(generated['schemas']), 3)
                for key in ['customize','review','schemas']:
                    self.assertTrue(generated[key])
                    self.assertFalse(set(generated[key]) - set(before))
                self.assertEqual(set(generated['scripts']), set(json.loads(before['package.json'])['scripts']))
                facts = json.loads(self.node('inspect',root))
                self.assertEqual(facts['layout'],layout)
                self.assertEqual(facts['problems'],[])
                self.assertEqual(facts['hints'],['核对运行时、pnpm 和冻结安装'])
                self.assertTrue(facts['styleExamples'])
                self.assertTrue(facts['evidence']['commitMsg'])
                self.assertEqual(facts['evidence']['record'],bundle.SPEC)
                record = facts['evidence']['records'][0]
                self.assertEqual(record['path'], 'README.md')
                self.assertEqual(record['skillVersion'], bundle.VERSION)
                readme = before['README.md'].decode()
                self.assertIn(f'## 工程规范接入记录 {bundle.SPEC}', readme)
                self.assertIn(f'依据 engineering-standards {bundle.VERSION}。', readme)
                self.assertEqual(len(facts['e2eSuites']),1)
                self.assertEqual(facts['e2eSuites'][0]['review'],[])
                self.assertEqual(json.loads(before['.codex/basic-memory.json'])['basicMemory']['repository'],'local/'+layout)
                self.assertFalse(any(path.startswith('.agents/skills/bm-') for path in before))
                self.assertIn('.agents/skills/project-knowledge/SKILL.md', before)
                bundle.links(before)
                self.assertEqual(before['LICENSE'], self.files['engineering-standards/LICENSE'])
                self.assertEqual(before['THIRD_PARTY_NOTICES.md'],
                                 self.files['engineering-standards/assets/NOTICE.md'])
                self.assertIn(b'(THIRD_PARTY_NOTICES.md)', before['README.md'])
                self.assertEqual(before['docs/knowledge/schemas/LICENSE'],
                                 self.files['basic-memory-setup/assets/vue-baseline/schemas/LICENSE'])
                for schema in ('coding-session', 'decision', 'task'):
                    name = 'docs/knowledge/schemas/' + schema + '.md'
                    header = before[name].decode().splitlines()
                    fields = header[1:header.index('---', 1)]
                    self.assertEqual([x for x in fields if x.startswith('permalink:')],
                                     [f'permalink: {layout}/schemas/{schema}'])
                    self.assertIn('SPDX-License-Identifier: AGPL-3.0-or-later', header)
                    self.assertRegex(before[name].decode(), r'\d{4}-\d{2}-\d{2}: Plumbline set the project permalink')
                    self.assertEqual(self.without_generation_date(before[name]),
                                     self.schema_for(layout, schema))
                self.assertEqual(before,bundle.tree(root))
                self.node('scaffold',root,ok=False)
                self.assertEqual(before,bundle.tree(root))

    def test_scaffold_reads_versions_from_its_own_skill(self):
        # Simulate a later revision in this test's disposable installation only.
        entry = self.scripts.parent / 'SKILL.md'
        original = entry.read_text(encoding='utf-8')
        revision = f'版本 {bundle.VERSION}，依据 Plumbline 工程规范 {bundle.SPEC}'
        self.assertEqual(original.count(revision), 1)
        entry.write_text(original.replace(revision, '版本 9.8.7，依据 Plumbline 工程规范 v3.21'),
                         encoding='utf-8')
        root = self.base / 'future'
        self.node('scaffold', root)
        record, = json.loads(self.node('inspect', root))['evidence']['records']
        self.assertEqual((record['version'], record['skillVersion']), ('v3.21', '9.8.7'))

        entry.write_text(original.replace(revision, ''), encoding='utf-8')
        missing = self.base / 'missing'
        result = subprocess.run(['node', self.scripts / 'scaffold.mjs', missing],
                                cwd=self.base, encoding='utf-8', capture_output=True, timeout=40)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('versions in SKILL.md', result.stderr)
        self.assertFalse(missing.exists())

    def without_generation_date(self, raw):
        body, count = re.subn(rb'^\d{4}-\d{2}-\d{2}: Plumbline set the project permalink\.\n',
                              b'', raw, flags=re.M)
        self.assertEqual(count, 1)
        return body

    def schema_for(self, project, schema):
        raw = self.files[f'basic-memory-setup/assets/vue-baseline/schemas/{schema}.md']
        return raw.replace(b'permalink: vue-baseline/schemas/',
                           f'permalink: {project}/schemas/'.encode(), 1)

    def test_schema_uses_project_not_directory_or_remote(self):
        root = self.base / 'folder'
        self.node('scaffold', root, '--name', 'trial-web', '--repository', 'org/other')
        for schema in ('coding-session', 'decision', 'task'):
            generated = (root / f'docs/knowledge/schemas/{schema}.md').read_bytes()
            self.assertEqual(self.without_generation_date(generated),
                             self.schema_for('trial-web', schema))

    def test_multiple_playwright_suites(self):
        root = self.base/'multi'
        self.node('scaffold',root,'--layout','workspace')
        pilot = root/'apps/web/e2e'
        pilot.mkdir()
        config = pilot/'playwright.config.ts'
        config.write_text("export default { testDir: '.', testMatch: 'reader.spec.ts' }")
        (pilot/'reader.spec.ts').write_text('')
        (pilot/'tsconfig.json').write_text('{"include":["*.ts"]}')
        (root/'apps/web/tsconfig.json').write_text('{"files":[],"references":[]}')
        package = root/'package.json'
        data = json.loads(package.read_text(encoding='utf-8'))
        data['scripts']['test:e2e:pilot'] = 'playwright test --config=apps/web/e2e/playwright.config.ts'
        data['scripts']['type-check'] = 'tsc -p tsconfig.json && pnpm --filter @multi/web run types'
        package.write_text(json.dumps(data))
        web = root/'apps/web/package.json'
        app = json.loads(web.read_text(encoding='utf-8'))
        app['scripts']['types'] = 'vue-tsc --build'
        web.write_text(json.dumps(app))
        eslint = root/'eslint.config.ts'
        eslint.write_text("""export default [
          {files:['apps/web/e2e/**/*.ts'], rules: { 'some-rule': 'error' }},
          {...playwright.configs['flat/recommended'], files: ['e2e/**/*.ts']},
        ]""")
        ci = root/'.github/workflows/ci.yml'
        ci.write_text('steps:\n  - run: pnpm test:e2e\n  # - run: pnpm test:e2e:pilot\n')
        # The root suite cannot stand in for the web suite, even with a local tsconfig.
        def inspect():
            before = bundle.tree(root)
            facts = json.loads(self.node('inspect',root))
            self.assertEqual(before,bundle.tree(root))
            suites = {s['config']:s for s in facts['e2eSuites']}
            self.assertEqual(len(suites),2)
            self.assertEqual(suites['playwright.config.ts']['review'],[])
            return suites['apps/web/e2e/playwright.config.ts'],facts['hints']

        suite,hints = inspect()
        self.assertEqual(suite['examples'],['apps/web/e2e/reader.spec.ts'])
        self.assertCountEqual(suite['review'],['typescript','eslint','forbidOnly','ci'])
        self.assertTrue(any('apps/web/e2e/playwright.config.ts' in h for h in hints))
        (root/'apps/web/tsconfig.json').write_text(
            '{ // project reference\n "files":[], "references":[{"path":"./e2e"},],}')
        eslint.write_text(eslint.read_text().replace("'e2e/**/*.ts'","'**/e2e/**/*.ts'"))
        config.write_text("export default {testDir: '.', forbidOnly: Boolean(process.env.CI)}")
        ci.write_text('steps:\n  - run: pnpm run test:e2e\n  - run: pnpm run test:e2e:pilot\n')
        suite,hints = inspect()
        self.assertEqual(suite['review'],[])
        self.assertEqual(suite['typescript']['configs'],['apps/web/e2e/tsconfig.json'])
        self.assertEqual(suite['ci'],['.github/workflows/ci.yml'])
        self.assertFalse(any('apps/web/e2e/playwright.config.ts' in h for h in hints))
        # Exclusions and dynamic settings must not silently count as full coverage.
        (pilot/'tsconfig.json').write_text('{"include":["*.ts"],"exclude":["reader.spec.ts"]}')
        config.write_text("export default {testDir: '.', forbidOnly: false /* forbidOnly: true */}")
        suite,_ = inspect()
        self.assertCountEqual(suite['review'],['typescript','forbidOnly'])

    def test_dynamic_config_and_unclaimed_specs(self):
        root = self.base/'demo'
        self.node('scaffold',root,'--layout','single')
        (root/'playwright.mobile.config.ts').write_text(
            "require('node:fs').writeFileSync('unsafe','ran');\n"
            "export default {testDir: process.env.SUITE, forbidOnly: flag}")
        (root/'tests/e2e').mkdir(parents=True)
        (root/'tests/e2e/other.spec.ts').write_text('')
        facts = json.loads(self.node('inspect',root))
        suites = {s['config']:s for s in facts['e2eSuites']}
        self.assertIn('testDir',suites['playwright.mobile.config.ts']['review'])
        self.assertIn('forbidOnly',suites['playwright.mobile.config.ts']['review'])
        self.assertEqual(facts['unmatchedE2E']['examples'],['tests/e2e/other.spec.ts'])
        self.assertFalse((root/'unsafe').exists())

    def test_auxiliary_config_and_filtered_script(self):
        root = self.base/'multi'
        self.node('scaffold',root,'--layout','workspace')
        design = root/'docs/design/demo'
        design.mkdir(parents=True)
        (design/'package.json').write_text('{"dependencies":{"vue":"3"}}')
        (design/'playwright.config.ts').write_text("export default {testDir:'.'}")
        (design/'demo.spec.ts').write_text('')
        web = root/'apps/web'
        (web/'pilot.ts').write_text(
            "export default {testDir:'./e2e',testMatch:'**/*.pw.ts',forbidOnly:!!process.env.CI}")
        (web/'e2e').mkdir()
        (web/'e2e/real.pw.ts').write_text('')
        (web/'e2e/helper.ts').write_text('')
        package = root/'package.json'
        data = json.loads(package.read_text(encoding='utf-8'))
        data['scripts']['check:ci'] = 'pnpm run browser'
        data['scripts']['browser'] = 'pnpm --filter @multi/web exec playwright test -c ./pilot.ts'
        package.write_text(json.dumps(data))
        ci = root/'.github/workflows/ci.yml'
        ci.write_text(ci.read_text(encoding='utf-8') + '\n  - run: pnpm check:ci\n',encoding='utf-8')
        facts = json.loads(self.node('inspect',root))
        suites = {s['config']:s for s in facts['e2eSuites']}
        self.assertEqual(facts['apps'],['apps/web'])
        self.assertEqual(facts['otherVuePackages'],['docs/design/demo'])
        self.assertEqual(suites['docs/design/demo/playwright.config.ts']['scope'],'auxiliary')
        self.assertFalse(any('docs/design' in hint for hint in facts['hints']))
        self.assertEqual(suites['apps/web/pilot.ts']['examples'],['apps/web/e2e/real.pw.ts'])
        self.assertEqual(suites['apps/web/pilot.ts']['ci'],['.github/workflows/ci.yml'])
        self.assertEqual(suites['apps/web/pilot.ts']['scripts'],['browser'])
        self.assertEqual(suites['apps/web/pilot.ts']['forbidOnly'],'ci')
        self.assertIn('typescript',suites['apps/web/pilot.ts']['review'])
        ci.write_text('steps:\n  - run: pnpm exec playwright test -c pilot.ts\n'
                      '    working-directory: apps/web\n')
        facts = json.loads(self.node('inspect',root))
        suites = {s['config']:s for s in facts['e2eSuites']}
        self.assertIn('ci',suites['playwright.config.ts']['review'])
        self.assertEqual(suites['apps/web/pilot.ts']['ci'],['.github/workflows/ci.yml'])

    def test_governance_records(self):
        root = self.base/'docs'
        (root/'docs/knowledge').mkdir(parents=True)
        (root/'docs/knowledge/history.md').write_text('工程规范 v9.99',encoding='utf-8')
        (root/'docs/engineering-governance.md').write_text(
            '# 工程治理\n## v1.18 采用决定\n按 engineering-standards 1.0.0 核查。\n'
            '## v1.14 迁移时的历史对照\n当时依据工程规范 v1.14。',encoding='utf-8')
        (root/'README.md').write_text('[policy](docs/local-guide.md#rules)\n[ignore](../outside.md)')
        (self.base/'outside.md').write_text('工程规范 v2.99',encoding='utf-8')
        (root/'docs/local-guide.md').write_text('依据全栈工程规范 v1.18。',encoding='utf-8')
        def inspect():
            return json.loads(self.node('inspect',root))

        facts = inspect()
        self.assertEqual(facts['evidence']['record'],'v1.18')
        records = facts['evidence']['records']
        self.assertEqual([r['path'] for r in records],
                         ['docs/engineering-governance.md','docs/local-guide.md'])
        self.assertEqual(records[0]['line'],2)
        self.assertEqual(records[0]['skillVersion'],'1.0.0')
        (root/'docs/工程治理.md').write_text('| 规范版本 | v1.18 |',encoding='utf-8')
        evidence = inspect()['evidence']
        self.assertIn('docs/工程治理.md',evidence['governanceDocs'])
        self.assertIn({'path':'docs/工程治理.md','line':1,'version':'v1.18'},evidence['records'])
        (root/'CONTRIBUTING.md').write_text('## 工程规范接入记录 v1.17',encoding='utf-8')
        facts = inspect()
        self.assertIsNone(facts['evidence'].get('record'))
        self.assertTrue(any('版本冲突' in hint for hint in facts['hints']))

    def test_legacy_record_and_ignored_examples(self):
        root = self.base/'legacy'
        root.mkdir()
        (root/'README.md').write_text(
            '<!-- 工程规范 v1.11 -->\n\n## 工程规范接入记录\n\n依据 v1.18。\n'
            '~~~md\n工程规范 v1.19\n~~~\n> 工程规范 v1.20\n',encoding='utf-8')
        records = json.loads(self.node('inspect',root))['evidence']['records']
        self.assertEqual(records,[{'path':'README.md','line':5,'version':'v1.18'}])

    def test_untrusted_sources(self):
        root = self.base/'mixed'
        self.node('scaffold',root,'--layout','workspace')
        (root/'pnpm-workspace.yaml').write_text("packages:\n  - 'apps/*'\n  - '!apps/skip'\n")
        (root/'lefthook.yml').write_text('pre-commit:\n  jobs: []\n')
        (root/'apps/skip').mkdir()
        (root/'apps/skip/package.json').write_text('{"name":"skip"}')
        (root/'.env').write_text('secret=never-echo')
        (root/'vite.config.js').write_text("require('node:fs').writeFileSync('unsafe','ran')")
        (root/'package.json').write_text('bad JSON')
        out = self.node('inspect',root)
        self.assertNotIn('never-echo',out)
        self.assertFalse((root/'unsafe').exists())
        data = json.loads(out)
        self.assertTrue(data['problems'])
        self.assertFalse(data['evidence']['commitMsg'])
        self.assertEqual([m['path'] for m in data['members'] if m['kind']=='member'],['apps/web'])

    def test_source_and_installed_inspection_keep_tool_choices_separate_from_coverage(self):
        app = self.base / 'existing app'
        shutil.copytree(bundle.ROOT / 'examples' / 'dual-suite', app,
                        ignore=shutil.ignore_patterns('node_modules', '.git', 'dist'))
        manifest = app / 'package.json'
        package = json.loads(manifest.read_text(encoding='utf-8'))
        package['devDependencies']['@biomejs/biome'] = '2.0.0'
        package['scripts']['format:check'] = 'biome check apps/web/src'
        manifest.write_text(json.dumps(package), encoding='utf-8')
        (app / 'biome.jsonc').write_text('{"formatter":{"enabled":true}}')
        # An unrelated package outside the workspace cannot satisfy the Vue tool choice.
        (app / 'docs').mkdir(exist_ok=True)
        (app / 'docs/package.json').write_text('{"devDependencies":{"oxlint":"1.0.0"}}')
        before = bundle.tree(app)
        source = bundle.ROOT / 'skills' / 'engineering-standards' / 'scripts' / 'inspect.mjs'
        for opts in ([], ['--summary', 'zh'], ['--summary', 'en'], ['--compact']):
            with self.subTest(args=opts):
                installed = self.node('inspect', app, *opts)
                self.assertEqual(installed, subprocess.check_output(
                    ['node', source, app, *opts], cwd=self.base, encoding='utf-8', timeout=40))
                if opts == ['--compact']:
                    brief = json.loads(installed)
                    self.assertEqual(brief['source'], 'inspect.mjs')
                    self.assertEqual(brief['gitState']['status'], 'not-repository')
                    self.assertIn('@biomejs/biome', brief['declaredTools'])
                    self.assertIn('oxlint', brief['toolReview'])
                    suite = next(s for s in brief['e2eSuites'] if 'test:keyboard' in s['scripts'])
                    self.assertEqual(suite['review'], ['typescript', 'eslint', 'forbidOnly'])
                    continue
                if opts:
                    self.assertIn('inspect.mjs', installed)
                    self.assertIn('@biomejs/biome', installed)
                    self.assertIn('oxlint', installed)
                    self.assertIn('typescript, eslint, forbidOnly', installed)
                    self.assertIn('未执行项目命令' if opts[-1] == 'zh'
                                  else 'no project commands run', installed)
                    continue
                report = json.loads(installed)
                root = next(m for m in report['members'] if m['kind'] == 'root')
                self.assertEqual(root['tools']['@biomejs/biome'], '2.0.0')
                self.assertIn('biome.jsonc', report['configs'])
                self.assertIn('oxlint', report['toolReview'])
                self.assertNotIn('eslint', report['toolReview'])
                self.assertIn('核对依赖 oxlint', report['hints'])
                suite = next(s for s in report['e2eSuites'] if 'test:keyboard' in s['scripts'])
                self.assertEqual(suite['review'], ['typescript', 'eslint', 'forbidOnly'])
        self.assertEqual(before, bundle.tree(app))

    def test_declared_check_is_unverified_until_explicit_execution(self):
        root = self.base / 'app'
        root.mkdir()
        (root / 'package.json').write_text(json.dumps({'scripts': {'lint': 'node check.cjs'}}))
        (root / 'check.cjs').write_text("require('fs').writeFileSync('ran', 'yes'); process.exit(7)")
        facts = json.loads(self.node('inspect', root))
        self.assertIn('lint', facts['members'][0]['scripts'])
        self.assertIn('未运行', facts['validation'])
        self.assertFalse((root / 'ran').exists())
        result = json.loads(self.node('verify', root, 'lint', ok=False))
        self.assertEqual(result['status'], '失败')
        self.assertTrue((root / 'ran').exists())

    def test_verification_fails_closed(self):
        (self.base/'package.json').write_text(json.dumps({'scripts':{
            'ok':'node -v','bad':'node -e "process.exit(5)"'}}))
        lines = self.node('verify',self.base,'ok','missing','bad',ok=False).splitlines()
        results = [json.loads(line) for line in lines]
        self.assertEqual([r['status'] for r in results],['通过','未运行','失败'])
        self.assertTrue(results[-1]['exit'])
        self.node('verify',self.base,'ok & echo unsafe',ok=False)

    def test_compact_verification_preserves_errors_and_full_logs_outside_target(self):
        root = self.base/'project'
        root.mkdir()
        (root/'package.json').write_text(json.dumps({'scripts': {
            'ok': 'node probe.cjs', 'bad': 'node probe.cjs fail'}}))
        (root/'probe.cjs').write_text(
            "console.log('before'); console.log('a'.repeat(50000));\n"
            "console.error('warning: check skipped'); console.log('Tests  3 passed | 1 skipped (4)');\n"
            "if(process.argv[2]) { console.error('src/a.ts:2:1 error TS2322');\n"
            " console.error('spawn EPERM'); process.exitCode=7; }\n"
            "for (let i=0;i<10;i++) console.error('warning: repeated '+i);\n"
            "console.error('cancelled: remaining tasks');\n"
            "console.log('after');\n", encoding='utf-8')
        tmp = self.base/'logs'
        tmp.mkdir()
        env = dict(os.environ, TEMP=str(tmp), TMP=str(tmp), TMPDIR=str(tmp))
        # pnpm can initialize its local metadata on the first script invocation.
        self.node('verify', root, 'ok', env=env)
        before = bundle.tree(root)
        stdout = self.node('verify', '--compact', root, 'bad', 'missing', 'ok', ok=False, env=env)
        self.node('verify', root, '--compact', 'ok & echo unsafe', ok=False, env=env)
        bad, missing, ok = map(json.loads, stdout.splitlines())
        self.assertLess(len(stdout), 6000)
        self.assertEqual([bad['status'], missing['status'], ok['status']], ['失败','未运行','通过'])
        self.assertNotEqual(bad['exit'], 0)
        self.assertIsNone(missing['exit'])
        self.assertNotIn('log', missing)
        self.assertEqual(ok['exit'], 0)
        self.assertIn('TS2322', str(bad['diagnostics']))
        self.assertEqual(bad['possibleBlocker'], 'EPERM')
        self.assertNotIn('possibleBlocker', ok)
        self.assertIn('cancelled', ok['notices'])
        self.assertGreater(ok['signals'], len(ok['diagnostics']))
        self.assertIn('skipped', str(ok['summaries']))
        self.assertEqual(ok['scope'], 'script exit only')
        self.assertNotEqual(ok['log'], bad['log'])
        for result in (bad, ok):
            log = Path(result['log'])
            self.assertTrue(log.resolve().is_relative_to(tmp))
            text = log.read_text(encoding='utf-8')
            for expected in ('before', 'a'*50000, 'warning: check skipped', 'warning: repeated 9', 'after'):
                self.assertIn(expected, text)
        self.assertEqual(before, bundle.tree(root))

    def test_compact_verification_refuses_project_local_logs_and_reports_spawn_error(self):
        root = self.base/'app'
        root.mkdir()
        (root/'package.json').write_text(json.dumps({'scripts':{'probe':'node -v'}}))
        before = bundle.tree(root)
        env = dict(os.environ, TEMP=str(root), TMP=str(root), TMPDIR=str(root))
        self.node('verify', root, '--compact', 'probe', ok=False, env=env)
        self.assertEqual(before, bundle.tree(root))
        proc = subprocess.run([shutil.which('node'), self.scripts/'verify.mjs', root, 'probe','--compact'],
                              env={**os.environ, 'PATH':str(self.base/'empty'), 'TEMP':str(self.base),
                                   'TMPDIR':str(self.base), 'TMP':str(self.base)},
                              capture_output=True, encoding='utf-8', timeout=20)
        self.assertNotEqual(proc.returncode, 0)
        item = json.loads(proc.stdout)
        # On Windows cmd may start but cannot resolve pnpm.
        self.assertIn(item['status'], ('失败', '外部条件阻塞'))
        self.assertTrue(item['reason'] if item['status']=='外部条件阻塞' else item['exit'])

    def test_backup_and_repeat(self):
        local = self.dest/bundle.NAMES[0]/'local.txt'
        local.write_text('keep')
        with redirect_stdout(StringIO()):
            bundle.install(self.files,self.dest)
            bundle.install(self.files,self.dest)
        backups = list(self.base.glob('standards-backup-*'))
        self.assertEqual(len(backups),1)
        self.assertEqual((backups[0]/bundle.NAMES[0]/'local.txt').read_text(),'keep')
        self.assertEqual(bundle.tree(self.dest),self.files)

    def test_repeat_does_not_replace_directories_or_touch_unmanaged_skills(self):
        unrelated = self.dest / 'other' / 'custom.md'
        unrelated.parent.mkdir()
        unrelated.write_text('keep')
        before = bundle.tree(self.dest)
        out = StringIO()
        with redirect_stdout(out), patch.object(Path, 'rename', side_effect=AssertionError):
            self.assertIsNone(bundle.install(self.files, self.dest))
        self.assertEqual(out.getvalue().count('unchanged'), 2)
        self.assertEqual(bundle.tree(self.dest), before)
        self.assertEqual(list(self.base.glob('standards-backup-*')), [])

    def test_restore_both_skills_preserves_local_edits_and_backup(self):
        for name in bundle.NAMES:
            (self.dest / name / 'SKILL.md').write_bytes(b'local\r\n')
            (self.dest / name / 'local.txt').write_bytes(b'\x00\xff')
        edited = bundle.tree(self.dest)
        with redirect_stdout(StringIO()):
            backup = bundle.install(self.files, self.dest)
            self.assertEqual(bundle.tree(backup), edited)
            self.assertEqual(bundle.tree(self.dest), self.files)
            replaced = bundle.restore(backup, self.dest)
        self.assertEqual(bundle.tree(self.dest), edited)
        self.assertEqual(bundle.tree(backup), edited)
        self.assertEqual(bundle.tree(replaced), self.files)

    def test_rollback_after_first_replacement_with_and_without_previous_install(self):
        first, second = bundle.NAMES
        for name in bundle.NAMES:
            (self.dest / name / 'SKILL.md').write_text('custom')
            (self.dest / name / 'local.txt').write_text('keep')
        rename = Path.rename
        for dest in (self.dest, self.base / 'empty'):
            with self.subTest(dest=dest):
                dest.mkdir(exist_ok=True)
                before = bundle.tree(dest)

                def fail_second(source, target):
                    if target == dest / second and source.parent.name.startswith('.plumbline-stage-'):
                        self.assertEqual((dest / first / 'SKILL.md').read_bytes(),
                                         self.files[first + '/SKILL.md'])
                        self.assertFalse(target.exists())
                        raise OSError('interrupted second move')
                    return rename(source, target)

                with redirect_stdout(StringIO()), patch.object(Path, 'rename', fail_second):
                    with self.assertRaisesRegex(OSError, 'interrupted second move'):
                        bundle.install(self.files, dest)
                self.assertEqual(bundle.tree(dest), before)
                self.assertEqual(list(self.base.glob('standards-backup-*')), [])
                self.assertEqual(list(self.base.glob('.plumbline-stage-*')), [])

    def test_post_install_verification_failure_rolls_back_both(self):
        for name in bundle.NAMES:
            (self.dest / name / 'local.txt').write_text('keep')
        before = bundle.tree(self.dest)
        rename = Path.rename

        def damaged_copy(source, target):
            result = rename(source, target)
            if target == self.dest / bundle.NAMES[1] and source.parent.name.startswith('.plumbline-stage-'):
                (target / 'SKILL.md').write_text('damaged')
            return result

        with redirect_stdout(StringIO()), patch.object(Path, 'rename', damaged_copy):
            with self.assertRaisesRegex(ValueError, 'Installation mismatch'):
                bundle.install(self.files, self.dest)
        self.assertEqual(bundle.tree(self.dest), before)

    def test_archive_is_reproducible_and_excludes_other_materials(self):
        second = self.base / 'again.zip'
        with redirect_stdout(StringIO()):
            bundle.build(second)
        self.assertEqual(self.archive.read_bytes(), second.read_bytes())
        # A digest in a historical section cannot identify the current candidate.
        expected = f'**{bundle.DEFAULT_ARCHIVE.name}** · SHA-256 `{bundle.digest(self.payload)}`'
        for suffix in ('.md', '.zh-CN.md'):
            page = bundle.ROOT / 'docs' / ('release-candidate' + suffix)
            intro = page.read_text(encoding='utf-8').partition('\n## ')[0]
            self.assertEqual([line for line in intro.splitlines() if 'SHA-256' in line], [expected],
                             page.name)
        with ZipFile(second) as z:
            self.assertTrue(all(entry.compress_type == ZIP_STORED for entry in z.infolist()))
            self.assertEqual({k.split('/')[0] for k in z.namelist()},
                             {*bundle.NAMES, 'manifest.json'})
            self.assertFalse(any('/official/' in k for k in z.namelist()))
            self.assertEqual(json.loads(z.read('manifest.json'))['sources'], bundle.sources())

    def test_alias_preserves_git_root_and_knowledge_binding(self):
        root = self.base / 'project folder'
        self.node('scaffold', root, '--layout', 'single', '--name', 'reader')
        if os.name == 'nt':
            import ctypes
            path = ctypes.create_unicode_buffer(32768)
            size = ctypes.windll.kernel32.GetShortPathNameW(str(root), path, len(path))
            self.assertTrue(0 < size < len(path))
            alias = Path(path.value)
            if alias == root:
                self.skipTest('This volume does not generate Windows short paths')
        else:
            alias = self.base / 'alias'
            alias.symlink_to(root, target_is_directory=True)
        self.assertTrue(alias.samefile(root))
        self.assertEqual(json.loads(self.node('inspect', alias))['gitRoot'], str(root))
        self.assertIsNone(json.loads(self.node('inspect', alias / 'src'))['gitRoot'])

        def bind(project):
            return json.loads(subprocess.check_output(
                ['node', project / 'scripts/knowledge.mjs', 'bind'], cwd=project,
                env={**os.environ, 'PROJECT_MEMORY_CACHE': str(self.base / 'cache')},
                encoding='utf-8', timeout=30))

        direct = bind(root)
        self.assertEqual(direct['root'], str(root))
        self.assertEqual(bind(alias), direct)

    def test_knowledge_notices_link_to_reviewed_public_revisions(self):
        # Keep the original acquisition IDs as provenance, not as GitHub links.
        base = 'https://github.com/Liranius/vue-baseline/'
        public = {
            base + 'tree/e9cf42ee33fd77a6b4ba88274fab0f5cbfaed42f',
            base + 'blob/3494a9d928bf3bd7128de6f424f605f9e916838f/THIRD_PARTY_NOTICES.md',
        }
        template = base + 'tree/b8564ebb949a4412e67cba5e643eb52c16c452e8'
        for path, expected in (
            (bundle.ROOT / 'THIRD_PARTY_NOTICES.md', public | {template}),
            (self.dest / 'engineering-standards/assets/NOTICE.md', public | {template}),
            (self.dest / 'basic-memory-setup/assets/vue-baseline/NOTICE.md', public),
        ):
            with self.subTest(notice=path):
                links = bundle.LINK.findall(path.read_text(encoding='utf-8'))
                self.assertEqual({url for url in links if url.startswith(base)}, expected)

    def test_source_archive_and_installed_notices(self):
        self.assertEqual(bundle.collect(), self.files)
        self.assertEqual(bundle.tree(self.dest), self.files)
        mit = (bundle.ROOT / 'LICENSE').read_bytes()
        self.assertTrue(mit.startswith(b'MIT License\n\nCopyright (c) 2026 Liranius'))
        for sample in ('dual-suite', 'existing-single', 'existing-nx'):
            self.assertEqual((bundle.ROOT / 'examples' / sample / 'LICENSE').read_bytes(), mit)
        self.assertIn(b'SPDX-License-Identifier: CC-BY-4.0',
                      (bundle.ROOT / 'standards/LICENSE').read_bytes())
        self.assertIn(b'(../standards/LICENSE)', (bundle.ROOT / bundle.MAPPING).read_bytes())
        memory = 'basic-memory-setup/assets/vue-baseline'
        upstream = b'1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356/plugins/codex'
        for notice in ((bundle.ROOT / 'THIRD_PARTY_NOTICES.md').read_bytes(),
                       self.files['engineering-standards/assets/NOTICE.md'],
                       self.files[f'{memory}/NOTICE.md']):
            for term in (b'MIT', b'AGPL-3.0-or-later', upstream):
                self.assertIn(term, notice)
        for name in ('coding-session', 'decision', 'task'):
            body = self.files[f'{memory}/schemas/{name}.md']
            self.assertIn(upstream + f'/schemas/{name}.md'.encode(), body)
            self.assertIn(b'2026-10-29', body)
            self.assertIn(b'2026-10-30', body)
            self.assertIn(b'../../../THIRD_PARTY_NOTICES.md', body)
        self.assertFalse(any('/bm-' in name for name in self.files))

    def test_forged_manifest_or_modified_payload_rejected_before_install(self):
        entry = 'engineering-standards/SKILL.md'
        before = bundle.tree(self.dest)
        for mode in ('payload', 'hash', 'revision', 'missing', 'license'):
            with self.subTest(mode=mode):
                manifest = bundle.reviewed()
                files = self.files.copy()
                if mode in ('payload', 'hash'):
                    files[entry] += b'local'
                if mode == 'hash':
                    manifest['sha256'][entry] = bundle.digest(files[entry])
                if mode == 'revision':
                    manifest['sources']['README.md']['revision'] = 'v9.99'
                if mode == 'missing':
                    del files[entry]
                if mode == 'license':
                    del files['basic-memory-setup/assets/vue-baseline/schemas/LICENSE']
                with ZipFile(self.archive, 'w') as z:
                    for key, data in files.items():
                        z.writestr(key, data)
                    z.writestr('manifest.json', bundle.encode(manifest))
                with self.assertRaises(ValueError):
                    bundle.install(bundle.verify(self.archive), self.dest)
                self.assertEqual(bundle.tree(self.dest), before)

    def test_templates_validate_links_and_licenses(self):
        files = self.files.copy()
        files['engineering-standards/assets/common/README.md.tpl'] += b'\n[bad](missing.md)'
        with self.assertRaisesRegex(ValueError, 'missing.md'):
            bundle.validate(files)
        for key in ('engineering-standards/LICENSE', 'basic-memory-setup/LICENSE',
                    'basic-memory-setup/assets/vue-baseline/schemas/LICENSE'):
            with self.subTest(path=key), self.assertRaises(ValueError):
                bundle.validate({k: v for k, v in self.files.items() if k != key})

    def test_optional_skills_are_all_or_nothing(self):
        # Stand-in bytes exercise local import without vendoring any official Skill.
        directory = self.base / 'official'
        root = self.base / 'demo'
        self.node('scaffold', root, '--official-skills', directory, ok=False)
        self.assertFalse(root.exists())
        inventory = self.scripts.parent / 'assets/official.json'
        pins = json.loads(inventory.read_bytes())
        for key in pins:
            path = directory / key
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(key.encode())
        self.node('scaffold', root, '--official-skills', directory, ok=False)
        self.assertFalse(root.exists())
        inventory.write_bytes(bundle.encode(bundle.hashes(bundle.tree(directory))))
        self.node('scaffold', root, '--official-skills', directory)
        for key in pins:
            self.assertEqual((root / '.agents/skills' / key).read_bytes(), key.encode())
        self.assertIn(b'bm-remember', (root / 'THIRD_PARTY_NOTICES.md').read_bytes())

    def test_existing_git_directory_and_identity_override(self):
        root = self.base / 'folder'
        subprocess.run(['git', 'init', '-q', root], check=True)
        git_files = bundle.tree(root / '.git')
        self.node('scaffold', root, '--name', 'app', '--repository', 'team/reader')
        self.assertEqual(git_files, bundle.tree(root / '.git'))
        config = json.loads((root / '.codex/basic-memory.json').read_bytes())['basicMemory']
        self.assertEqual((config['primaryProject'], config['repository']), ('app', 'team/reader'))
        self.assertIn(b'PROJECT_MEMORY_CACHE', (root / 'scripts/knowledge.mjs').read_bytes())

    def test_corruption(self):
        with ZipFile(self.archive,'a') as z:
            z.writestr('../extra','x')
        with self.assertRaises(ValueError):
            bundle.verify(self.archive)


if __name__ == '__main__':
    unittest.main()
