#!/usr/bin/env python3
"""Seal one reviewed mobile layout commit and eleven unchanged runtime sources."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

BASE = 'cbf82d43a378e29ca8c94cd5f431bb838b2d01e6'
BRANCH = 'work/telefoni-vaade-20261215'
PREFIX = 'selqiro-telefoni-vaade-20261215'
DIRECTORY = 'scripts/releases/mobile_layout/'
MODULES = ('settings', 'journal', 'verification', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
TEST_FILES = ('tests/mobile-layout/header-scroll.test.cjs',
              'tests/news/client-return.test.cjs',
              'tests/news/client-ui.test.cjs',
              'tests/profile-announcements-v1/ui-text-disclosure.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')


def git(repo, *args):
    result = subprocess.run(['/usr/bin/git', '--no-pager', '--no-replace-objects',
        '--literal-pathspecs', '-C', str(repo), '-c', 'core.hooksPath=/dev/null',
        '-c', 'core.fsmonitor=false', *args], stdin=subprocess.DEVNULL,
        capture_output=True, timeout=30, check=False)
    if result.returncode != 0:
        raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
    return result.stdout


def build(repo, candidate, count, destination):
    repo, destination = Path(repo).resolve(), Path(destination).absolute()
    if destination.exists() or destination.is_symlink() or destination.parent.resolve() != destination.parent:
        raise ValueError('PACKAGE_OUTPUT_INVALID')
    if type(count) is not int or not 1 <= count <= 500:
        raise ValueError('PACKAGE_TEST_COUNT_INVALID')
    commit = git(repo, 'rev-parse', '--verify', '--end-of-options', candidate + '^{commit}').decode().strip()
    if not re.fullmatch('[0-9a-f]{40}', commit):
        raise ValueError('PACKAGE_COMMIT_INVALID')
    if git(repo, 'rev-list', '--parents', '-n', '1', commit).decode().split() != [commit, BASE]:
        raise ValueError('PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED')
    tree = git(repo, 'rev-parse', '--verify', commit + '^{tree}').decode().strip()
    if not re.fullmatch('[0-9a-f]{40}', tree):
        raise ValueError('PACKAGE_TREE_INVALID')
    files = {name + '.py': git(repo, 'show', commit + ':' + DIRECTORY + name + '.py') for name in MODULES}
    files['README.txt'] = git(repo, 'show', commit + ':' + DIRECTORY + 'README.txt')
    settings = {node.targets[0].id: ast.literal_eval(node.value)
                for node in ast.parse(files['settings.py']).body
                if isinstance(node, ast.Assign) and len(node.targets) == 1
                and isinstance(node.targets[0], ast.Name)}
    if (settings.get('BASE') != BASE or settings.get('BRANCH') != BRANCH
            or settings.get('PREFIX') != PREFIX or settings.get('FORMAT') != 'selqiro-mobile-layout-release-v1'):
        raise ValueError('PACKAGE_SETTINGS_BINDING_INVALID')
    if settings.get('TEST_FILES') != TEST_FILES or settings.get('ROUTES') != ROUTES:
        raise ValueError('PACKAGE_VERIFICATION_SCOPE_INVALID')
    for name in TEST_FILES:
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
    manifest = {'format': 'selqiro-mobile-layout-package-v1', 'base_commit': BASE,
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
        'release_scope': 'presentation_only', 'mac_execution': 'not_performed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--test-count', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.test_count, args.output), indent=2))
