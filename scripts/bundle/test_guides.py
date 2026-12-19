"""Check the assistant-facing guides and preserve independent engineering verification."""
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unittest

import bundle


GUIDES = ('README', 'docs/quickstart', 'docs/comparison', 'docs/scope', 'docs/acceptance',
          'docs/human-evaluation', 'docs/distribution', 'docs/verification', 'docs/new-projects',
          'docs/release-candidate')
EXAMPLES = ('dual-suite', 'existing-single', 'existing-nx')
INSPECT = 'skills/engineering-standards/scripts/inspect.mjs'


def guide(name, language):
    suffix = '.zh-CN.md' if language == 'zh' else '.md'
    return (bundle.ROOT / (name + suffix)).read_text(encoding='utf-8')


def blocks(body, kind):
    return re.findall(r'^```' + kind + r'\n(.*?)\n```$', body, re.M | re.S)


def section(body, anchor):
    start = body.index(f'<a id="{anchor}"></a>')
    return body[start:].split('\n<a id="', 1)[0]


def numeric_rows(body):
    """Keep version labels and measurements, ignoring translated text and table spacing."""
    rows = []
    for line in body.splitlines():
        if not line.startswith('|'):
            continue
        label, *cells = [part.strip() for part in line.strip('|').split('|')]
        if cells and all(re.fullmatch(r'[\d,]+(?:[.:]\d+)?', v) for v in cells):
            version = re.search(r'\d+\.\d+(?:\.\d+)?', label)
            rows.append((version[0] if version else '', *(v.replace(',', '') for v in cells)))
    return rows


class GuideTests(unittest.TestCase):
    def test_installation_routes_select_the_same_pair(self):
        for lang, suffix in [('en', '.md'), ('zh', '.zh-CN.md')]:
            with self.subTest(language=lang):
                home = guide('README', lang)
                quick = guide('docs/quickstart', lang)
                install = guide('docs/distribution', lang)
                self.assertIn(f'(docs/distribution{suffix}#install)', home)
                for anchor in ('codex', 'vercel', 'loaded'):
                    self.assertIn(f'(distribution{suffix}#{anchor})', quick)

                # The two copyable routes must agree with the installation guide.
                native, = [line for line in home.splitlines()
                           if line.startswith('> ') and '$skill-installer' in line]
                self.assertIn(native, install.splitlines())
                self.assertIn('Liranius/plumbline', native)
                for name in bundle.NAMES:
                    self.assertIn(f'`skills/{name}`', native)
                    self.assertTrue((bundle.ROOT / 'skills' / name / 'SKILL.md').is_file())

                add, = blocks(home, 'sh')
                self.assertIn(add, blocks(install, 'sh'))
                self.assertRegex(add, r'^npx skills@[\d.]+ add Liranius/plumbline/skills ')
                self.assertCountEqual(re.findall(r'--skill (\S+)', add), bundle.NAMES)
                self.assertIn('-a claude-code', add)
                for flag in ('-g', '--copy'):
                    self.assertIn(flag, add.split())
                for command in blocks(install, 'sh'):
                    self.assertNotRegex(command, r'(?:^|\s)(?:-y|--yes|--all)(?:\s|$)')
                self.assertIn('$engineering-standards', section(install, 'loaded'))

    def test_assistant_tasks_and_evidence_are_visible(self):
        for lang, suffix in [('en', '.md'), ('zh', '.zh-CN.md')]:
            with self.subTest(language=lang):
                home = guide('README', lang)
                quick = guide('docs/quickstart', lang)
                self.assertIn(f'(docs/quickstart{suffix})', home)
                self.assertIn('(standards/README.md)', home)
                self.assertIn('test.only', home)
                for page in (home, quick):
                    prompts = [line for line in page.splitlines()
                               if line.startswith('> ') and '$engineering-standards' in line]
                    self.assertTrue(any('当前项目' in line or 'this project' in line
                                        for line in prompts))
                    self.assertTrue(any('Vue 3' in line for line in prompts))
                for task in ('adopt', 'new-project', 'your-project'):
                    self.assertIn('$engineering-standards', section(quick, task))
                labels = (('脚本', '规范', 'AI 复核', '实测') if lang == 'zh' else
                          ('Script', 'Standard', 'AI review', 'Tested'))
                for label in labels:
                    self.assertIn(f'[{label}]', section(quick, 'your-project'))

    def test_comparison_follows_both_tasks_and_links_to_the_matching_evidence(self):
        for lang, suffix in [('en', '.md'), ('zh', '.zh-CN.md')]:
            with self.subTest(language=lang):
                home = guide('README', lang)
                quick = guide('docs/quickstart', lang)
                details = guide('docs/comparison', lang)
                comparison = section(home, 'comparison').split('\n## ', 2)[1]
                install = home.index('$skill-installer')
                prompts = [m.start() for m in re.finditer(r'^> .*\$engineering-standards', home, re.M)]
                self.assertGreaterEqual(len(prompts), 2)
                for pos in prompts:
                    self.assertLess(install, pos)
                    self.assertLess(pos, home.index('<a id="comparison">'))
                for marker in ('1.1.4', 'Node', 'test.only', 'debugger', 'E2E', 'Token'):
                    self.assertIn(marker.lower(), comparison.lower())
                for anchor in ('existing', 'new-project', 'limits'):
                    self.assertIn(f'(docs/comparison{suffix}#{anchor})', comparison)
                for task, case in (('adopt', 'existing'), ('new-project', 'new-project')):
                    self.assertIn(f'(comparison{suffix}#{case})', section(quick, task))
                self.assertIn('1.1.4', section(details, 'existing'))
                self.assertIn('1.1.3', section(details, 'new-project'))
                self.assertIn('test.only', section(details, 'new-project'))
                self.assertIn('1.1.5', section(details, 'limits'))
                self.assertIn(f'(acceptance{suffix}#coverage)', section(details, 'history'))
                self.assertIn(f'(comparison{suffix}#four)', guide('docs/release-candidate', lang))
                for page in (home, details):
                    self.assertNotRegex(page, r'\.validation[/\\]|[A-Za-z]:[/\\]Users[/\\]|file:///')

    def test_existing_project_discloses_the_sample_before_showing_results(self):
        for lang, markers in (
            ('en', ('public Nx example', 'synthetic', 'seeded gaps')),
            ('zh', ('公开的 Nx 示例', '合成', '预设缺口')),
        ):
            for page, anchor in (('README', 'comparison'), ('docs/comparison', 'existing')):
                with self.subTest(language=lang, page=page):
                    intro = section(guide(page, lang), anchor).partition('\n|')[0]
                    for marker in markers:
                        self.assertIn(marker.casefold(), intro.casefold())

    def test_stale_build_followup_distinguishes_engineering_checks_from_ai_delivery(self):
        for lang, markers in (
            ('en', ('candidate', 'five', 'engineering checks', 'have not rerun the AI comparison')),
            ('zh', ('候选版', '五个', '工程复验', '尚未用 1.1.5 重跑 AI 交付对照')),
        ):
            # Require the qualification next to the miss, before the cost table and links.
            home = section(guide('README', lang), 'comparison')
            followup = home.partition('E2E')[2].partition('\n|')[0]
            limits = section(guide('docs/comparison', lang), 'limits')
            for page, body in (('README', followup), ('docs/comparison', limits)):
                with self.subTest(language=lang, page=page):
                    for marker in ('1.1.5', *markers):
                        self.assertIn(marker.casefold(), body.casefold())

    def test_published_costs_keep_the_original_tasks_and_versions(self):
        # Version (empty for direct requests), seconds, uncached input, cached input, output, total.
        four = [('', '571.52', '43773', '2514137', '12309', '2570219'),
                ('1.18', '886.23', '124677', '9381816', '24902', '9531395'),
                ('1.1.3', '742.65', '102898', '4867043', '18527', '4988468'),
                ('1.1.4', '694.76', '95006', '5994340', '17937', '6107283')]
        new = [('', '669.81', '40109', '977540', '24139', '1041788'),
               ('1.1.3', '674.56', '89430', '4296221', '23446', '4409097')]
        for lang in ('en', 'zh'):
            with self.subTest(language=lang):
                details = guide('docs/comparison', lang)
                self.assertEqual(numeric_rows(section(details, 'four')), four)
                self.assertEqual(numeric_rows(section(details, 'new-project')), new)
                home = section(guide('README', lang), 'comparison')
                self.assertEqual(numeric_rows(home), [
                    ('', '9:32', '11:35'), ('', four[0][2], four[3][2]),
                    ('', four[0][-1], four[3][-1]), ('', '10', '35')])

    def test_user_guides_do_not_require_internal_tools(self):
        for lang in ('en', 'zh'):
            for name in ('README', 'docs/quickstart', 'docs/comparison', 'docs/distribution', 'docs/scope'):
                with self.subTest(language=lang, page=name):
                    page = guide(name, lang)
                    self.assertNotRegex(page, r'\.mjs\b|--dry-run|scripts/bundle/|'
                                              r'github\.com/Liranius/vue(?:-nest)?-baseline')
                    for command in blocks(page, 'sh'):
                        self.assertRegex(command, r'^npx skills@[\d.]+ (add|remove|update) ')
                        self.assertNotIn('\n', command)

    def test_existing_project_evaluation_keeps_the_briefing_neutral(self):
        for lang, suffix in [('en', '.md'), ('zh', '.zh-CN.md')]:
            with self.subTest(language=lang):
                page = guide('docs/human-evaluation', lang)
                start = section(page, 'start')
                self.assertIn(f'(../README{suffix})', start)
                prompts = '\n'.join(line for line in start.splitlines() if line.startswith('> '))
                self.assertTrue(prompts)
                self.assertNotRegex(prompts.casefold(), r'engineering-standards|安装|install|token|1\.1\.5|'
                                    r'额度|耗时|成本|对比|quota|cost|comparison')
                self.assertIn(f'(../README{suffix}#comparison)', section(page, 'debrief'))
                stages = ('prepare', 'start', 'observe', 'evidence', 'next-task', 'debrief',
                          'assess', 'record')
                positions = [page.index(f'<a id="{key}">') for key in stages]
                self.assertEqual(positions, sorted(positions))

    def test_maintainers_can_copy_an_empty_record_with_separate_outcomes(self):
        for lang, suffix in [('en', '.md'), ('zh', '.zh-CN.md')]:
            with self.subTest(language=lang):
                candidate = section(guide('docs/release-candidate', lang), 'human')
                self.assertIn(f'(human-evaluation{suffix}#record)', candidate)
                self.assertIn(f'(human-evaluation{suffix})', guide('docs/acceptance', lang))
                page = guide('docs/human-evaluation', lang)
                record, = blocks(section(page, 'record'), 'markdown')
                fields = (('可用性', '工程有效性', '产品价值', '后续工作', '首页对比') if lang == 'zh'
                          else ('Usability', 'Engineering effectiveness', 'Product value',
                                'Next work', 'homepage comparison'))
                for field in fields:
                    self.assertIn(field, record)
                rows = [line for line in record.splitlines() if line.startswith('|')][2:]
                self.assertGreaterEqual(len(rows), 6)
                for row in rows:
                    self.assertEqual([s.strip() for s in row.split('|')[2:-1]], [''] * 4)

    def test_observers_separate_discovery_task_use_and_verified_outcomes(self):
        for lang, labels in (
            ('en', ['Discovery', 'Task use', 'Requirement met']),
            ('zh', ['发现指引', '实际使用', '要求落实']),
        ):
            with self.subTest(language=lang):
                page = guide('docs/human-evaluation', lang)
                evidence = section(page, 'evidence')
                rows = [[s.strip() for s in line.strip('|').split('|')]
                        for line in evidence.splitlines() if line.startswith('|')][2:]
                self.assertEqual([row[0] for row in rows], labels)
                self.assertIn('SKILL.md', rows[0][1])
                self.assertRegex(rows[0][1], r'alone shows only|只能确认')
                self.assertRegex(rows[1][1], r'host invocation|宿主调用')
                self.assertRegex(rows[1][1], r'observable action|具体操作')
                self.assertRegex(rows[2][1], r'verification|验证')
                record, = blocks(section(page, 'record'), 'markdown')
                for label in labels:
                    self.assertIn(f'- {label}', record)
                self.assertRegex(section(page, 'next-task'), r'does not count as a failure|不算失败')

    def test_observers_record_starting_context_and_each_version_separately(self):
        for lang, suffix in [('en', '.md'), ('zh', '.zh-CN.md')]:
            with self.subTest(language=lang):
                page = guide('docs/human-evaluation', lang)
                prep = section(page, 'prepare')
                self.assertIn('1.1.5', prep)
                self.assertRegex(prep, r'fresh session|新会话')
                self.assertRegex(prep, r'everyday settings intact|无需清空记忆')
                evidence = section(page, 'evidence')
                self.assertRegex(evidence, r'existing authorization|已有授权')
                self.assertRegex(evidence, r'cannot count as one independent|不能拼成一次独立')
                record, = blocks(section(page, 'record'), 'markdown')
                self.assertRegex(record, r'working directory|工作目录')
                heading = '版本分段' if lang == 'zh' else 'Version segment'
                segment = record.partition('## ' + heading)[2].split('\n## ', 1)[0]
                fields = (('来源', '版本', '协助', '授权', '结论') if lang == 'zh'
                          else ('source', 'version', 'assistance', 'authorization', 'conclusions'))
                for field in fields:
                    self.assertIn(field, segment.casefold())
                candidate = section(guide('docs/release-candidate', lang), 'human')
                self.assertIn(f'(human-evaluation{suffix}#evidence)', candidate)

    def test_maintainer_guide_keeps_distribution_and_engineering_checks(self):
        for lang in ('en', 'zh'):
            with self.subTest(language=lang):
                checks = guide('docs/verification', lang)
                self.assertIn(bundle.DEFAULT_ARCHIVE.name, checks)
                self.assertIn(f'verified {len(bundle.read_json("skills.json"))}', checks)
                commands = blocks(checks, 'sh')
                self.assertIn('node verification/dual-suite.mjs --install-browser', commands)
                self.assertIn('node verification/existing.mjs', commands)
                self.assertIn('node verification/new-projects.mjs', commands)
                self.assertIn('node "../plumbline/skills/engineering-standards/scripts/'
                              'verify.mjs" . type-check build', commands)
                self.assertIn('node .trial/skills/engineering-standards/scripts/scaffold.mjs '
                              '../reader --layout single --name reader --dry-run', commands)

    def test_commands_match_in_both_languages(self):
        for name in GUIDES:
            with self.subTest(page=name):
                en = blocks(guide(name, 'en'), 'sh')
                zh = blocks(guide(name, 'zh'), 'sh')
                self.assertEqual(zh, [s.replace('--summary en', '--summary zh') for s in en])
        for lang in ('en', 'zh'):
            commands = [f'node {INSPECT} examples/{sample} --summary {lang}' for sample in EXAMPLES]
            for page in ('docs/verification', 'docs/acceptance'):
                lines = '\n'.join(blocks(guide(page, lang), 'sh')).splitlines()
                self.assertEqual([line for line in lines if line.startswith(f'node {INSPECT} ')],
                                 commands)

    def test_project_and_sample_commands_start_in_different_directories(self):
        # A reader may open a terminal in the app, not in the Plumbline checkout.
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / 'plumbline'
            app = Path(tmp) / 'reader app'
            scripts = Path(INSPECT).parent
            shutil.copytree(bundle.ROOT / scripts, source / scripts)
            shutil.copytree(bundle.ROOT / 'examples' / 'existing-single', app,
                            ignore=shutil.ignore_patterns('node_modules', 'dist', '.git'))
            probe = f"require('node:fs').existsSync('{INSPECT}')"
            for cwd, expected in [(source, 'true'), (app, 'false')]:
                self.assertEqual(subprocess.check_output(
                    ['node', '-p', probe], cwd=cwd, encoding='utf-8', timeout=30).strip(), expected)
            script = '../plumbline/' + INSPECT
            for lang in ('en', 'zh'):
                with self.subTest(lang=lang):
                    commands = blocks(guide('docs/verification', lang), 'sh')
                    self.assertIn(f'node -p "{probe}"', commands)
                    self.assertIn(f'node "{script}" . --summary {lang}', commands)
                    output = subprocess.check_output(
                        ['node', script, '.', '--summary', lang],
                        cwd=app, encoding='utf-8', timeout=30)
                    self.assertIn('sample-org/notes', output)
                    self.assertIn('vue', output)

    def test_published_excerpts_match_actual_summaries(self):
        # Run fixed arguments only. Never execute arbitrary Markdown.
        for lang in ('en', 'zh'):
            excerpts = blocks(guide('docs/acceptance', lang), 'text')
            self.assertEqual(len(excerpts), len(EXAMPLES))
            for sample, excerpt in zip(EXAMPLES, excerpts):
                with self.subTest(language=lang, sample=sample):
                    output = subprocess.check_output(
                        ['node', INSPECT, 'examples/' + sample, '--summary', lang],
                        cwd=bundle.ROOT, encoding='utf-8', timeout=30)
                    lines = iter(line.strip() for line in output.splitlines())
                    self.assertGreaterEqual(len(excerpt.splitlines()), 3)
                    for line in excerpt.splitlines():
                        self.assertIn(line.strip(), lines, f'{sample}: {line}')

    def test_local_links_and_anchors(self):
        # Include directory links and retain the real case on Windows.
        index = {}
        for folder, dirs, names in os.walk(bundle.ROOT):
            dirs[:] = [d for d in dirs if d not in {
                '.git', '.runtime', 'node_modules', '.trial', '.validation', 'dist', '__pycache__', '.nx'}]
            for name in dirs + names:
                path = Path(folder) / name
                key = path.relative_to(bundle.ROOT).as_posix()
                index[key] = b''
                if key.endswith('.md') and (key.startswith(('docs/', 'standards/')) or '/' not in key):
                    index[key] = path.read_bytes()
        bundle.links(index)
