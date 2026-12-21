"""Build and install the reviewed Plumbline Skills with Python 3.10+."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import posixpath
import re
import stat
import tempfile
from zipfile import BadZipFile, ZipFile, ZipInfo, ZIP_STORED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
NAMES = ('engineering-standards', 'basic-memory-setup')
VERSION = '1.1.6'
SPEC = 'v1.18'
DEFAULT_ARCHIVE = HERE / '.runtime' / f'plumbline-skills-{VERSION}.zip'
COVERAGE = {
    'README.md': ['adoption', 'acceptance'],
    'monorepo/工程规范.md': ['repository', 'workspace', 'nx', 'acceptance'],
    'monorepo/工具链清单.md': ['adoption', 'repository', 'workspace'],
    'frontend/通用规范.md': ['vue-vite', 'acceptance'],
    'frontend/工具链清单.md': ['vue-vite', 'repository'],
    'frontend/Vite适配.md': ['vue-vite'],
    'frontend/Vue适配.md': ['vue-vite', 'acceptance'],
}
MAPPING = 'docs/standards-map.md'
ANCHOR = re.compile(r'<a id="([^"]+)"></a>')
LINK = re.compile(r'\]\(([^)\s]+)\)')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def read_json(name):
    return json.loads((HERE / name).read_text(encoding='utf-8'))


def links(files):
    """Check local paths with exact case, including generated Markdown assets."""
    for path, raw in files.items():
        if not path.endswith(('.md', '.md.tpl')):
            continue
        for ref in LINK.findall(raw.decode()):
            if ref.startswith(('https://', 'http://')):
                continue
            target, _, anchor = ref.partition('#')
            dest = posixpath.normpath(posixpath.join(posixpath.dirname(path), target)) if target else path
            if dest not in files:
                raise ValueError(f'{path}: missing link {ref}')
            if anchor and anchor not in ANCHOR.findall(files[dest].decode()):
                raise ValueError(f'{path}: missing anchor {ref}')


def sources():
    """Bind each named section to one reviewed mapping row and its guide."""
    base = ROOT / 'standards'
    paths = {p.relative_to(base).as_posix() for p in base.rglob('*.md')}
    if paths != set(COVERAGE):
        raise ValueError(f'复核规范范围 {sorted(paths ^ set(COVERAGE))}')
    table = (ROOT / MAPPING).read_text(encoding='utf-8')
    rows = {path: {} for path in COVERAGE}
    guides = {path: set() for path in COVERAGE}
    for line in table.splitlines():
        if not line.startswith('| ['):
            continue
        refs = LINK.findall(line)
        if len(refs) < 3 or not all(p.startswith('../standards/') for p in refs[:-2]):
            raise ValueError(f'条款映射不完整 {line}')
        guide = Path(refs[-2]).stem
        if refs[-2] != f'../skills/{NAMES[0]}/references/{guide}.md':
            raise ValueError(f'指导路径不符 {guide}')
        for source in refs[:-2]:
            key, _, anchor = source.removeprefix('../standards/').partition('#')
            if key not in rows or not anchor or anchor in rows[key]:
                raise ValueError(f'未知或重复条款 {source}')
            rows[key][anchor] = line
            guides[key].add(guide)

    result = {}
    for key, review in COVERAGE.items():
        body = (base / key).read_text(encoding='utf-8')
        revision = re.search(r'修订[： ]+(v\d+\.\d+)', body)
        if not revision:
            raise ValueError(f'Missing revision {key}')
        revision = revision[1]
        anchors = ANCHOR.findall(body)
        if sorted(anchors) != sorted(rows[key]) or guides[key] != set(review) or not anchors:
            raise ValueError(f'{key}: 复核锚点、条款映射与指导 {review}')
        if key == 'README.md' and revision != SPEC:
            raise ValueError('规范总览版本不符')
        result[key] = {
            'revision': revision, 'sha256': digest(body.encode()), 'review': review,
            'anchors': anchors, 'mapping': digest(encode(rows[key])),
        }
    return result


def check_sources():
    previous = read_json('sources.json')
    actual = sources()
    changed = {k: v['review'] for k, v in actual.items() if previous.get(k) != v}
    for key in sorted(previous.keys() - actual.keys()):
        changed[key] = '已移出覆盖范围'
    if changed:
        raise ValueError(f'规范发生变化，复核对应指导、模板与用例后再更新快照 {changed}')
    return actual


def plain(path):
    # Reject junctions too on Python versions before Path.is_junction.
    if path.is_symlink() or (path.exists() and
            getattr(path.lstat(), 'st_file_attributes', 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT):
        raise ValueError(f'Refusing linked path {path}')


def tree(path):
    plain(path)
    if not path.exists():
        return {}
    if not path.is_dir():
        raise ValueError(f'Expected directory {path}')
    files = {}
    for directory, dirs, names in os.walk(path, onerror=raise_error):
        for name in dirs + names:
            plain(Path(directory) / name)
        for name in names:
            item = Path(directory) / name
            if not item.is_file():
                raise ValueError(item)
            files[item.relative_to(path).as_posix()] = item.read_bytes()
    return dict(sorted(files.items()))


def raise_error(error):
    raise error


def check_paths(paths):
    seen = set()
    for key in paths:
        parts = key.split('/')
        if (len(parts) < 2 or parts[0] not in NAMES or '\\' in key or ':' in key
                or key.casefold() in seen or any(
                    p in ('', '.', '..', '.git', 'node_modules', '__pycache__', '.runtime')
                    or p.rstrip('. ') != p or p.startswith('.env') for p in parts)):
            raise ValueError(f'Invalid package path {key}')
        seen.add(key.casefold())


def validate(files):
    check_paths(files)
    links(files)
    eng, mem = NAMES
    assets = f'{mem}/assets/vue-baseline'
    required = [f'{eng}/references/{guide}.md' for v in COVERAGE.values() for guide in v]
    required += [f'{eng}/scripts/{name}.mjs' for name in (
        'inspect', 'verify', 'scaffold', 'e2e', 'governance', 'nx', 'runtime', 'adoption')]
    required += [f'{eng}/assets/{name}' for name in (
        'NOTICE.md', 'common/LICENSE.tpl', 'common/README.md.tpl', 'official.json',
        'vue-vite/src/App.vue.tpl', 'workspace/pnpm-workspace.yaml.tpl', 'nx/nx.json.tpl')]
    required += [f'{mem}/references/{name}.md' for name in ('implementation', 'acceptance')]
    required += [f'{assets}/{name}' for name in (
        'LICENSE', 'NOTICE.md', 'knowledge.mjs', 'knowledge-review.mjs', 'basic-memory.json',
        'codex-config.toml', 'codex-hooks.json', 'project-knowledge.skill.md',
        'knowledge.test.ts', 'knowledge-review.test.ts', 'schemas/LICENSE')]
    for name in NAMES:
        entry = files.get(f'{name}/SKILL.md', b'').decode()
        if not entry.startswith(f'---\nname: {name}\ndescription: ') or '\n---\n' not in entry:
            raise ValueError(f'Invalid Skill entry {name}')
        required += [f'{name}/agents/openai.yaml', f'{name}/LICENSE']
    for key in required:
        if not files.get(key):
            raise ValueError(f'Missing Skill asset {key}')
    if f'版本 {VERSION}，依据 Plumbline 工程规范 {SPEC}' not in files[f'{eng}/SKILL.md'].decode():
        raise ValueError('Skill version mismatch')
    if b'GNU AFFERO GENERAL PUBLIC LICENSE' not in files[f'{assets}/schemas/LICENSE']:
        raise ValueError('Missing schema license')
    for name in ('coding-session', 'decision', 'task'):
        key = f'{assets}/schemas/{name}.md'
        if b'SPDX-License-Identifier: AGPL-3.0-or-later' not in files.get(key, b''):
            raise ValueError(f'Missing schema notice {key}')
    expected = {
        f'bm-{name}/{part}' for name in ('orient', 'decide', 'writing', 'remember', 'checkpoint')
        for part in ('LICENSE', 'SKILL.md', 'agents/openai.yaml', 'assets/icon.svg')}
    if set(json.loads(files[f'{eng}/assets/official.json'])) != expected:
        raise ValueError('Invalid optional Skill inventory')


def collect():
    files = {f'{name}/{k}': data for name in NAMES
             for k, data in tree(ROOT / 'skills' / name).items()}
    validate(files)
    license_text = (ROOT / 'LICENSE').read_bytes()
    for key in [*(f'{n}/LICENSE' for n in NAMES),
                f'{NAMES[0]}/assets/common/LICENSE.tpl', f'{NAMES[1]}/assets/vue-baseline/LICENSE']:
        if files[key] != license_text:
            raise ValueError(f'MIT notice differs {key}')
    scope = {f'standards/{k}': data for k, data in tree(ROOT / 'standards').items()}
    scope[MAPPING] = (ROOT / MAPPING).read_bytes()
    # Index referenced repository paths with their actual spelling even on Windows.
    scope['scripts/bundle/sources.json'] = encode(sources())
    for doc, data in list(scope.items()):
        for ref in LINK.findall(data.decode()):
            if ref.startswith(('http://', 'https://', '#')):
                continue
            key = posixpath.normpath(posixpath.join(posixpath.dirname(doc), ref.split('#')[0]))
            if key in scope:
                continue
            here = ROOT
            for part in key.split('/'):
                if part not in os.listdir(here):
                    raise ValueError(f'{doc}: missing link {ref}')
                here = here / part
            scope[key] = b''
    links(scope)
    return files


def hashes(files):
    return {key: digest(data) for key, data in files.items()}


def reviewed():
    return {'version': VERSION, 'standards': SPEC,
            'sources': read_json('sources.json'), 'sha256': read_json('skills.json')}


def check():
    check_sources()
    files = collect()
    expected, actual = read_json('skills.json'), hashes(files)
    if expected != actual:
        changed = [k for k in sorted(expected.keys() | actual.keys()) if expected.get(k) != actual.get(k)]
        raise ValueError(f'Unreviewed Skill changes {changed}')
    return files


def build(archive):
    files = check()
    files['manifest.json'] = encode(reviewed())
    archive.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(archive, 'w') as z:
        for key, data in sorted(files.items()):
            entry = ZipInfo(key)
            entry.create_system = 3
            # Keep the archive reproducible across zlib and zlib-ng builds of Python.
            z.writestr(entry, data, compress_type=ZIP_STORED)
    print(archive, digest(archive.read_bytes()))


def verify(archive):
    expected = reviewed()
    check_paths(expected['sha256'])
    with ZipFile(archive) as z:
        if sorted(z.namelist()) != sorted([*expected['sha256'], 'manifest.json']):
            raise ValueError('Archive inventory mismatch')
        if z.read('manifest.json') != encode(expected):
            raise ValueError('Manifest differs from reviewed snapshot')
        files = {}
        for key, sha in expected['sha256'].items():
            data = z.read(key)
            if digest(data) != sha:
                raise ValueError(f'Checksum mismatch {key}')
            files[key] = data
    validate(files)
    return files


def replace_skills(groups, dest):
    """Stage all replacements before moving originals into one persistent backup."""
    plain(dest)
    dest.mkdir(exist_ok=True, parents=True)
    dest = dest.resolve()
    changes = {}
    for name, new in groups.items():
        target = dest / name
        old = tree(target)
        if target.exists() and old == new:
            print(name, 'unchanged')
            continue
        delta = [k for k in old.keys() | new.keys() if old.get(k) != new.get(k)]
        print(name, 'changed files', len(delta), 'local only', sorted(old.keys() - new.keys()))
        changes[name] = (old if target.exists() else None, new)
    if not changes:
        return None

    with tempfile.TemporaryDirectory(dir=dest.parent, prefix='.plumbline-stage-') as tmp:
        stage = Path(tmp)
        for name, (_, new) in changes.items():
            (stage / name).mkdir()
            for key, data in new.items():
                path = stage / name / key
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            if tree(stage / name) != new:
                raise ValueError(f'Staging mismatch {name}')
        done = []
        backup = None
        try:
            for name, (old, new) in changes.items():
                target = dest / name
                saved = None
                if target.exists() != (old is not None) or tree(target) != (old or {}):
                    raise ValueError(f'Destination changed during install {name}')
                if old is not None:
                    if not backup:
                        backup = Path(tempfile.mkdtemp(dir=dest.parent, prefix='standards-backup-'))
                        print('backup', backup)
                    saved = backup / name
                    target.rename(saved)
                done.append((target, saved))
                (stage / name).rename(target)
                if tree(target) != new:
                    raise ValueError(f'Installation mismatch {name}')
        except BaseException as error:
            failures = []
            for target, saved in reversed(done):
                try:
                    if target.exists():
                        target.rename(stage / target.name)
                    if saved:
                        saved.rename(target)
                except OSError as exc:
                    failures.append(str(exc))
            if failures:
                raise RuntimeError(f'Rollback incomplete. Inspect {backup}: {failures}') from error
            if backup:
                backup.rmdir()
            raise
    for name in changes:
        print('installed', dest / name)
    return backup


def install(files, dest):
    validate(files)
    if hashes(files) != read_json('skills.json'):
        raise ValueError('Unreviewed install payload')
    groups = {name: {k[len(name)+1:]: data for k, data in files.items()
                     if k.startswith(name + '/')} for name in NAMES}
    return replace_skills(groups, dest)


def restore(backup, dest):
    # Backups can include edits and extra local files. Never treat them as ZIPs.
    plain(backup)
    names = {p.name for p in backup.iterdir()}
    if not names or names - set(NAMES) or backup.resolve() == dest.resolve():
        raise ValueError('Expected a separate Skill backup directory')
    return replace_skills({n: tree(backup / n) for n in NAMES if n in names}, dest)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['build', 'verify', 'install', 'restore', 'snapshot', 'check'])
    parser.add_argument('--archive', type=Path, default=DEFAULT_ARCHIVE)
    parser.add_argument('--dest', type=Path)
    parser.add_argument('--backup', type=Path)
    args = parser.parse_args()
    if args.action == 'snapshot':
        current = sources()
        files = collect()
        (HERE / 'sources.json').write_bytes(encode(current))
        (HERE / 'skills.json').write_bytes(encode(hashes(files)))
        print('Recorded', len(current), 'sources and', len(files), 'Skill files')
    elif args.action == 'check':
        files = check()
        print('Reviewed', len(COVERAGE), 'sources and', len(files), 'Skill files')
    elif args.action == 'restore':
        if not args.dest or not args.backup:
            parser.error('restore requires --backup and --dest')
        restore(args.backup, args.dest)
    else:
        if args.action == 'build':
            build(args.archive)
        files = verify(args.archive)
        print('verified', len(files))
        if args.action == 'install':
            if not args.dest:
                parser.error('install requires an explicit --dest skills-directory')
            install(files, args.dest)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, BadZipFile, RuntimeError) as exc:
        raise SystemExit(str(exc)) from exc
