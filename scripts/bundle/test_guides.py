"""Keep the two languages tied to the same checkout, commands and CLI output."""
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unittest

import bundle


GUIDES = ('README', 'docs/quickstart', 'docs/scope', 'docs/acceptance',
          'docs/distribution', 'docs/new-projects', 'docs/release-candidate')
EXAMPLES = ('dual-suite', 'existing-single', 'existing-nx')
INSPECT = 'skills/engineering-standards/scripts/inspect.mjs'


def guide(name, language):
    suffix = '.zh-CN.md' if language == 'zh' else '.md'
    return (bundle.ROOT / (name + suffix)).read_text(encoding='utf-8')


def blocks(body, kind):
    return re.findall(r'^```' + kind + r'\n(.*?)\n```$', body, re.M | re.S)


class GuideTests(unittest.TestCase):
    def test_commands_match_in_both_languages(self):
        for name in GUIDES:
            with self.subTest(page=name):
                en = blocks(guide(name, 'en'), 'sh')
                zh = blocks(guide(name, 'zh'), 'sh')
                self.assertEqual(zh, [s.replace('--summary en', '--summary zh') for s in en])
        for lang in ('en', 'zh'):
            commands = [f'node {INSPECT} examples/{sample} --summary {lang}' for sample in EXAMPLES]
            for page in ('README', 'docs/quickstart', 'docs/acceptance'):
                lines = '\n'.join(blocks(guide(page, lang), 'sh')).splitlines()
                self.assertEqual([line for line in lines if line.startswith(f'node {INSPECT} ')],
                                 commands[:1] if page == 'README' else commands)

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
                    commands = blocks(guide('docs/quickstart', lang), 'sh')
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
                '.git', '.runtime', 'node_modules', '.trial', 'dist', '__pycache__', '.nx'}]
            for name in dirs + names:
                path = Path(folder) / name
                key = path.relative_to(bundle.ROOT).as_posix()
                index[key] = b''
                if key.endswith('.md') and (key.startswith(('docs/', 'standards/')) or '/' not in key):
                    index[key] = path.read_bytes()
        bundle.links(index)
