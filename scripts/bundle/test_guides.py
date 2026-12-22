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


def install_request(page, marker):
    request, = [line for line in page.splitlines() if line.startswith('> ') and marker in line]
    return request


def candidate_record(lang, anchor):
    # Later release records may start with an unanchored heading.
    return section(guide('docs/release-candidate', lang), anchor).split('\n## ', 2)[1]


def table_rows(record):
    return [[cell.strip() for cell in line.strip('|').split('|')]
            for line in record.splitlines() if line.startswith('|')][2:]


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

                self.assertIn(f'(docs/distribution{suffix}#vercel)', home)
                self.assertNotRegex(home, r'\bskills@\S+\s+add\b')
                native = install_request(home, '$skill-installer')
                self.assertEqual(native, install_request(section(install, 'codex'), '$skill-installer'))
                self.assertIn('Liranius/plumbline', native)
                vercel = section(install, 'vercel')
                request = install_request(home, 'Vercel Skills CLI')
                self.assertEqual(request, install_request(vercel, 'Vercel Skills CLI'))
                for name in bundle.NAMES:
                    self.assertIn(f'`skills/{name}`', native)
                    self.assertIn(f'`{name}`', request)
                    self.assertTrue((bundle.ROOT / 'skills' / name / 'SKILL.md').is_file())

                for marker in ('`npx skills@1.11.0`', '`add`', '`Liranius/plumbline/skills`',
                               '`--skill`', '`-a`', '`-g --copy`'):
                    self.assertIn(marker, request)
                add, = blocks(vercel, 'sh')
                pair = [token for name in bundle.NAMES for token in ('--skill', name)]
                self.assertEqual(add.split(), ['npx', 'skills@1.11.0', 'add', 'Liranius/plumbline/skills',
                                               *pair, '-a', 'claude-code', '-g', '--copy'])
                update, remove = blocks(section(install, 'upgrade'), 'sh')
                self.assertEqual(update.split(), ['npx', 'skills@1.11.0', 'update', '-g', *bundle.NAMES])
                self.assertEqual(remove.split(), ['npx', 'skills@1.11.0', 'remove', *bundle.NAMES,
                                                  '-g', '-a', 'claude-code'])
                for command in blocks(install, 'sh'):
                    self.assertNotRegex(command, r'(?<![\w-])(?:-y|--yes|--all)\b')
                self.assertIn('$engineering-standards', section(install, 'loaded'))

    def test_vercel_pin_warning_precedes_the_default_branch_request(self):
        for lang, suffix, branch, failure in [
            ('zh', '.zh-CN.md', '默认分支', '分支名'),
            ('en', '.md', 'default branch', 'branch name'),
        ]:
            with self.subTest(language=lang):
                page = guide('docs/distribution', lang)
                vercel = section(page, 'vercel')
                lead = vercel.split(install_request(vercel, 'Vercel Skills CLI'))[0]
                warning, = [p for p in lead.split('\n\n') if '`tree/<' in p]
                for marker in ('1.11.0', branch, failure,
                               '(#codex)', '`--ref`', '(#controlled)', 'ZIP',
                               f'(release-candidate{suffix}#installation-116)'):
                    self.assertIn(marker, warning)
                self.assertRegex(warning, r'64(?: 位十六进制的|-character) SHA-256')
                self.assertRegex(warning, r'40(?: 位十六进制提交号|-character hexadecimal commit IDs)')
                self.assertIn('不要截短' if lang == 'zh' else 'Do not truncate', warning)
                self.assertIn('`--ref`', section(page, 'codex'))
                self.assertIn(f'(verification{suffix}#controlled)', section(page, 'controlled'))

    def test_vercel_requests_forbid_auto_confirmation_and_cancel_overwrites(self):
        for lang, rule, cancel in [
            ('zh', '不要向 `skills add` 传入 `-y` 或 `--yes`。', '如出现覆盖提示，立即取消。'),
            ('en', 'Do not pass `-y` or `--yes` to `skills add`.',
             'Cancel immediately if prompted to overwrite.'),
        ]:
            for name in ('README', 'docs/distribution'):
                with self.subTest(language=lang, page=name):
                    request = install_request(guide(name, lang), 'Vercel Skills CLI')
                    self.assertIn(rule, request)
                    self.assertIn(cancel, request)
                    # Only the prohibition may mention these flags in the copyable request.
                    self.assertNotRegex(request.replace(rule, '', 1), r'(?<![\w-])(?:-y|--yes|--all)\b')

    def test_install_requests_check_for_copies_before_writing(self):
        for lang, gate, checks, shared, risk in [
            ('zh', '仅当两项都不存在时', ('只读', '项目级', '用户级', '链接', '停止', '不覆盖'),
             '共享', ('自动确认', '覆盖')),
            ('en', 'Only if both are absent', ('without writing', 'project', 'user', 'links',
                                             'stop', 'do not overwrite'),
             'shared', ('automatically confirm', 'overwrite')),
        ]:
            for name in ('README', 'docs/distribution'):
                with self.subTest(language=lang, page=name):
                    page = guide(name, lang)
                    for marker in ('$skill-installer', 'Vercel Skills CLI'):
                        prompt = install_request(page, marker)
                        before, after = prompt.split(gate)
                        for check in checks:
                            self.assertIn(check, before.lower())
                        if marker == '$skill-installer':
                            self.assertIn('skills/engineering-standards', after)
                            continue
                        self.assertIn(shared, before)
                        self.assertIn('npx skills@', after)
                        warning, = [line for line in page.splitlines()
                                    if not line.startswith('> ') and '1.11.0' in line and '`-y`' in line]
                        for word in ('`add`', *risk):
                            self.assertIn(word, warning)
                        self.assertLess(page.index(warning), page.index(prompt))
                    if name == 'docs/distribution':
                        lead = section(page, 'vercel').split('```sh', 1)[0]
                        self.assertIn(warning, lead)
                        manual = lead.split('### ', 1)[1]
                        self.assertIn('(#install)', manual)
                        self.assertIn('两项都不存在' if lang == 'zh' else 'both are absent', manual)

    def test_install_recovery_protects_existing_files_and_rechecks_loading(self):
        for lang, partial, single, duplicate, restore in [
            ('zh', ('第二项', '保留原有', '本次新增', '搜索路径外'),
             ('只找到一项', '保留', '来源', '原渠道'),
             ('两个渠道', '备份', '共享'), ('版本不符', '完整备份', '同一版本')),
            ('en', ('second destination', 'Preserve the original', 'only the newly created',
                    'outside discovery paths'),
             ('Only one Skill', 'Keep', 'source', 'original channel'),
             ('two channels', 'back up', 'shares'), ('Wrong version', 'complete backup', 'same revision')),
        ]:
            with self.subTest(language=lang):
                page = guide('docs/distribution', lang)
                for anchor in ('install', 'codex', 'loaded', 'upgrade'):
                    self.assertIn('(#recovery)', section(page, anchor))
                recovery = section(page, 'recovery')
                for case in (partial, single, duplicate, restore):
                    row, = [line for line in recovery.splitlines() if line.startswith('|') and case[0] in line]
                    for marker in case[1:]:
                        self.assertIn(marker, row)
                for anchor in ('install', 'upgrade', 'loaded'):
                    self.assertIn(f'(#{anchor})', recovery)

    def test_dependency_audit_matches_across_candidate_guides(self):
        rows = []
        for lang in ('en', 'zh'):
            page = guide('docs/release-candidate', lang)
            audit = candidate_record(lang, 'dependencies-116')
            for marker in ('1.1.5', '1.1.6', '5d683798', '8.3.8', '4.1.12', '24.1.1',
                           '14.0.7', '11.0.13', 'GHSA-p4f5-76q4-ffq7'):
                self.assertIn(marker, audit)
            self.assertIn(bundle.VERSION, guide('docs/distribution', lang))
            self.assertIn('pnpm test:dependencies', blocks(guide('docs/verification', lang), 'sh'))
            self.assertIn('pnpm test:dependencies', '\n'.join(blocks(page, 'sh')).splitlines())
            overrides = section(page, 'overrides-116').split('\n## ', 1)[0]
            trials = table_rows(overrides)
            self.assertEqual([r[1] for r in trials], ['`^13.0.6`', '`~10.2.4`', '`11.0.8`'])
            for row, count in zip(trials, (4, 2, 1)):
                self.assertIn(f' {count} ', row[2])
            self.assertIn('WSL Ubuntu 22.04', overrides)
            rows.append([row[1:] for row in table_rows(audit)])
        self.assertEqual(rows[0], rows[1])
        self.assertEqual([r[:2] for r in rows[0]],
                         [[str(v), '0'] for v in (2, 9, 9, 10, 13, 13, 14)])
        for row in rows[0]:
            self.assertRegex(row[2], r'^`[a-f0-9]{12}`$')

    def test_candidate_116_records_hosted_runs_and_dependabot_outcome(self):
        repo = 'https://github.com/Liranius/plumbline'
        merged = '531effeff6033ac186763dc00e2ce5cebbe760000c5c963764815ce1724c0645'
        for lang, columns in [
            ('zh', ['严重', '高危', '中危', '低危', '已修复', '当时仍开放']),
            ('en', ['Critical', 'High', 'Medium', 'Low', 'Fixed', 'Open at the time']),
        ]:
            with self.subTest(language=lang):
                record = candidate_record(lang, 'hosted-116')
                self.assertIn(f'({repo}/pull/4)', record)
                self.assertIn(f'[`{merged[:8]}`]({repo}/commit/{merged})', record)
                for commit, runs in [('d7465c57', ['50850962950', '50851382149']),
                                     (merged[:8], ['50855192876'])]:
                    paragraph, = [p for p in record.split('\n\n') if f'`{commit}`' in p]
                    self.assertCountEqual(re.findall(re.escape(repo) + r'/actions/runs/(\d+)\)', paragraph),
                                          runs)
                for marker in ('Windows', 'Ubuntu 24.04', '(#dependencies-116)',
                               'Dependabot', '`fixed`'):
                    self.assertIn(marker, record)
                for count, suite in [(46, 'Node'), (55, 'Python')]:
                    self.assertRegex(record, rf'\b{count} (?:项 )?{suite}\b')
                header = next(line for line in record.splitlines() if line.startswith('|'))
                self.assertEqual([cell.strip() for cell in header.strip('|').split('|')][1:], columns)
                row, = table_rows(record)
                self.assertEqual(row[1:], ['6', '6', '32', '6', '50', '0'])

    def test_candidate_116_separates_installation_discovery_and_task_results(self):
        for lang, suffix, automatic, manual, offline, simulated, checked in [
            ('zh', '.zh-CN.md', '两次均自动发现', '未自动发现', '未调用 Claude 模型', '模拟起点',
             '独立验收'),
            ('en', '.md', 'discovered automatically both times', 'No automatic discovery',
             'No Claude model call', 'simulated baseline', 'Independent checks'),
        ]:
            with self.subTest(language=lang):
                record = candidate_record(lang, 'installation-116')
                for marker in ('531effef', '5d683798', '1.1.6', '1.1.5', '0.179.0', '1.11.0',
                               '`-g --copy`', f'(distribution{suffix}#vercel)',
                               f'(distribution{suffix}#upgrade)'):
                    self.assertIn(marker, record)
                self.assertRegex(record, r'\b69 (?:个文件|files)')
                native, codex, claude = table_rows(record)
                self.assertIn('Codex', native[0])
                self.assertIn(automatic, native[1])
                self.assertIn('Nx', native[2])
                self.assertIn('Vercel', codex[0])
                self.assertIn('Codex', codex[0])
                self.assertIn(manual, codex[1])
                self.assertIn('预览' if lang == 'zh' else 'previews', codex[2])
                self.assertIn('Claude Code 2.1.353', claude[0])
                self.assertIn(offline, claude[2])
                upgrade, = [p for p in record.split('\n\n') if simulated in p]
                for marker in ('Vercel', *bundle.NAMES):
                    self.assertIn(marker, upgrade)
                # Keep each measurement with the task that produced it.
                tasks = [line for line in record.splitlines() if line.startswith('- ')]
                for label, metrics in [
                    ('`planned`', ['42']),
                    ('Nx 新建' if lang == 'zh' else 'Nx generation', ['45']),
                    (checked, ['24', '1', 'Chromium']),
                    ('`be3db382de1a`', ['553']),
                ]:
                    matching = [line for line in tasks if label in line]
                    self.assertEqual(len(matching), 1, label)
                    for metric in metrics:
                        self.assertRegex(matching[0], rf'\b{metric}\b')

    def test_candidate_separates_discovery_invocation_and_unverified_routes(self):
        for lang, suffix, offline, manual in [
            ('zh', '.zh-CN.md', '未调用 Claude 模型', ('未自动发现', '显式加入', '待验证')),
            ('en', '.md', 'No sign-in or Claude model call',
             ('No automatic discovery', 'explicitly', 'unverified')),
        ]:
            with self.subTest(language=lang):
                record = candidate_record(lang, 'installation-115')
                for marker in ('6104eae2', '1.11.0', '69', '0.179.0', '1.1.5', '42', '`planned`',
                               '`pinia`', 'E2E', '1.1.2', '`overwrites`', '(#installation-requests-115)',
                               f'(distribution{suffix}#recovery)'):
                    self.assertIn(marker, record)
                claude, = [line for line in record.splitlines() if 'Claude Code 2.1.353' in line]
                self.assertIn(offline, claude)
                user, = [line for line in record.splitlines()
                         if line.startswith(('| Vercel, Codex user', '| Vercel，Codex 用户'))]
                for marker in manual:
                    self.assertIn(marker, user)

    def test_candidate_records_bilingual_requests_before_the_flag_restriction(self):
        for lang, installed, reuse, stop in [
            ('zh', '首装成功', '复用', '停止'),
            ('en', 'Installed', 'Reused', 'Stopped'),
        ]:
            with self.subTest(language=lang):
                record = candidate_record(lang, 'installation-requests-115')
                for marker in ('16', 'Codex', '1.11.0', '`codex`', '69', '12', '`skills add`',
                               '(#installation-flags-115)'):
                    self.assertIn(marker, record)
                fresh, existing, conflict, partial = table_rows(record)
                self.assertEqual(fresh[1:3], [installed, installed])
                self.assertIn('`-y`', fresh[3])
                self.assertIn('`--yes`', fresh[4])
                self.assertEqual(existing[1:], [reuse, reuse, stop, stop])
                for version in ('1.1.5', '1.1.2'):
                    self.assertIn(version, conflict[0])
                self.assertIn('`basic-memory-setup`', partial[0])
                for row in (conflict, partial):
                    self.assertEqual(row[1:], [stop] * 4)

    def test_candidate_separates_revised_vercel_first_installs_from_conflict_checks(self):
        for lang, languages, absent, limits in [
            ('zh', ('中文', '英文'), '无', ('非交互', '未出现覆盖提示', '未复测冲突')),
            ('en', ('Chinese', 'English'), 'None',
             ('non-interactive', 'No overwrite prompt', 'did not repeat conflict checks')),
        ]:
            with self.subTest(language=lang):
                record = candidate_record(lang, 'installation-flags-115')
                for marker in ('6104eae2', '1.1.5', 'Codex', '1.11.0', '69', '`-y`', '`--yes`', *limits):
                    self.assertIn(marker, record)
                for suffix in ('.zh-CN.md', '.md'):
                    self.assertIn(f'(distribution{suffix}#vercel)', record)
                self.assertRegex(record, r'(?m)^\|.*`npx`.*\|.*`skills add`.*\|')
                self.assertEqual(table_rows(record), [[label, absent, absent, '1', '0']
                                                      for label in languages])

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
                self.assertIn(bundle.VERSION, prep)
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
