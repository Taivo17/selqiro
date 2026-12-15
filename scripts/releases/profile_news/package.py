#!/usr/bin/env python3
"""Seal one reviewed News commit and the unchanged accepted release runtime."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile

BASE = '6f10bd2e1a4e6058451f693d84cb0c373069a8fb'
BRANCH = 'work/uudised-20261215'
PREFIX = 'selqiro-uudised-20261215'
DIRECTORY = 'scripts/releases/profile_news/'
DATABASE = 'supabase/releases/profile-news-v1/'
MODULES = ('settings', 'journal', 'verification', 'database_protocol', 'database', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')


def git(repo, *args):
    result = subprocess.run(['/usr/bin/git', '--no-pager', '-C', str(repo),
        '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', *args],
        stdin=subprocess.DEVNULL, capture_output=True, timeout=30, check=False)
    if result.returncode != 0:
        raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
    return result.stdout


def build(repo, candidate, count, destination):
    repo, destination = Path(repo).resolve(), Path(destination).absolute()
    if destination.exists() or destination.is_symlink() or destination.parent.resolve() != destination.parent:
        raise ValueError('PACKAGE_OUTPUT_INVALID')
    if type(count) is not int or not 1 <= count <= 500:
        raise ValueError('PACKAGE_TEST_COUNT_INVALID')
    commit = git(repo, 'rev-parse', '--verify', candidate + '^{commit}').decode().strip()
    if git(repo, 'rev-list', '--parents', '-n', '1', commit).decode().split() != [commit, BASE]:
        raise ValueError('PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED')
    tree = git(repo, 'rev-parse', '--verify', commit + '^{tree}').decode().strip()
    files = {name + '.py': git(repo, 'show', commit + ':' + DIRECTORY + name + '.py') for name in MODULES}
    files['README.txt'] = git(repo, 'show', commit + ':' + DIRECTORY + 'README.txt')
    settings = {node.targets[0].id: ast.literal_eval(node.value)
                for node in ast.parse(files['settings.py']).body
                if isinstance(node, ast.Assign) and len(node.targets) == 1
                and isinstance(node.targets[0], ast.Name)}
    if (settings.get('BASE') != BASE or settings.get('BRANCH') != BRANCH
            or settings.get('PREFIX') != PREFIX or settings.get('FORMAT') != 'selqiro-profile-news-release-v1'):
        raise ValueError('PACKAGE_SETTINGS_BINDING_INVALID')
    test_files = settings.get('TEST_FILES')
    if (type(test_files) is not tuple or not 1 <= len(test_files) <= 20
            or len(set(test_files)) != len(test_files)
            or any(type(name) is not str or not name.startswith('tests/news/')
                   or not name.endswith('.test.cjs') or len(name) > 256
                   or any(part in ('', '.', '..') for part in name.split('/')) for name in test_files)):
        raise ValueError('PACKAGE_TEST_FILE_SCOPE_INVALID')
    for name in test_files:
        try:
            git(repo, 'cat-file', '-e', commit + ':' + name)
        except ValueError:
            raise ValueError('PACKAGE_TEST_FILE_MISSING') from None
    for names, source, target in ((REUSED, 'scripts/releases/my_area_management/', 'runtime/'),
            (SUPERVISOR, 'scripts/releases/profile_announcements/', 'supervisor_runtime/')):
        for name in names:
            path = source + name + '.py'
            value = git(repo, 'show', commit + ':' + path)
            if value != git(repo, 'show', BASE + ':' + path):
                raise ValueError('ACCEPTED_RUNTIME_CHANGED')
            files[target + name + '.py'] = value
    for name in DATABASE_FILES:
        files['database/' + name] = git(repo, 'show', commit + ':' + DATABASE + name)
    contract = json.loads(files['database/expected-contract.json'])
    if contract.get('format') != 'selqiro-profile-news-release-contract-v1':
        raise ValueError('DATABASE_CONTRACT_INVALID')
    for name in ('preflight.sql', 'apply.sql', 'verify.sql'):
        if contract['sql_sha256'][name] != hashlib.sha256(files['database/' + name]).hexdigest():
            raise ValueError('DATABASE_FILE_CHANGED')
    pin = files['database/cli-pin.json']
    if pin != git(repo, 'show', BASE + ':supabase/releases/owner-content-removal-v1/cli-pin.json'):
        raise ValueError('ACCEPTED_CLI_PIN_CHANGED')
    manifest = {'format': 'selqiro-profile-news-package-v1', 'base_commit': BASE,
        'candidate_commit': commit, 'candidate_tree': tree, 'candidate_branch': BRANCH, 'test_count': count,
        'files': {name: hashlib.sha256(raw).hexdigest() for name, raw in sorted(files.items())}}
    raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'
    digest = hashlib.sha256(raw).hexdigest()
    entry = git(repo, 'show', commit + ':' + DIRECTORY + 'bootstrap.py')
    if entry.count(b'@MANIFEST_SHA256@') != 1:
        raise ValueError('PACKAGE_ENTRY_TEMPLATE_INVALID')
    files.update({'manifest.json': raw, 'uuenda.py': entry.replace(b'@MANIFEST_SHA256@', digest.encode())})
    for name, value in files.items():
        if len(value) > 2 * 1024 * 1024:
            raise ValueError('PACKAGE_FILE_TOO_LARGE')
        if name.endswith('.py'):
            ast.parse(value.decode(), filename=name, feature_version=(3, 9))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, value in sorted(files.items()):
            info = zipfile.ZipInfo(PREFIX + '/' + name, date_time=(2026, 12, 15, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, value)
    return {'file': str(destination), 'bytes': destination.stat().st_size,
        'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(), 'manifest_sha256': digest,
        'candidate_commit': commit, 'candidate_tree': tree, 'test_count': count,
        'archive_files': len(files), 'unchanged_runtime_sources': len(REUSED) + len(SUPERVISOR),
        'database_write_limit': 1, 'independent_readback_required': True,
        'mac_execution': 'not_performed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--test-count', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.test_count, args.output), indent=2))
