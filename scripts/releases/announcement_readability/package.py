#!/usr/bin/env python3
"""Create the small pinned Git release package after committing reviewed source."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile

BASE = '3b8b44432ec798912f04593b110615999787e270'
BRANCH = 'work/teadete-loetavus-20261213'
PREFIX = 'selqiro-teadete-loetavus-20261213'
DIRECTORY = 'scripts/releases/announcement_readability/'
MODULES = ('support', 'reporting', 'journal', 'git_guard', 'build_outputs', 'verification', 'workflow')


def git(repo, *args):
    value = subprocess.run(['/usr/bin/git', '--no-pager', '-C', str(repo),
        '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', *args],
        stdin=subprocess.DEVNULL, capture_output=True, timeout=30, check=False)
    if value.returncode != 0:
        raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
    return value.stdout


def build(repo, candidate, count, destination):
    repo, destination = Path(repo).resolve(), Path(destination).resolve()
    if destination.exists() or type(count) is not int or not 1 <= count <= 200:
        raise ValueError('PACKAGE_OUTPUT_OR_TEST_COUNT_INVALID')
    commit = git(repo, 'rev-parse', '--verify', candidate + '^{commit}').decode().strip()
    if git(repo, 'rev-list', '--parents', '-n', '1', commit).decode().split() != [commit, BASE]:
        raise ValueError('PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED')
    tree = git(repo, 'rev-parse', '--verify', commit + '^{tree}').decode().strip()
    files = {name + '.py': git(repo, 'show', commit + ':' + DIRECTORY + name + '.py') for name in MODULES}
    files['README.txt'] = git(repo, 'show', commit + ':' + DIRECTORY + 'README.txt')
    manifest = {'format': 'selqiro-announcement-readability-package-v1',
        'base_commit': BASE, 'candidate_commit': commit, 'candidate_tree': tree,
        'candidate_branch': BRANCH, 'test_count': count,
        'files': {name: hashlib.sha256(raw).hexdigest() for name, raw in sorted(files.items())}}
    raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'
    digest = hashlib.sha256(raw).hexdigest()
    entry = git(repo, 'show', commit + ':' + DIRECTORY + 'bootstrap.py')
    if entry.count(b'@MANIFEST_SHA256@') != 1:
        raise ValueError('PACKAGE_ENTRY_TEMPLATE_INVALID')
    files.update({'manifest.json': raw, 'uuenda.py': entry.replace(b'@MANIFEST_SHA256@', digest.encode())})
    for name, value in files.items():
        if name.endswith('.py'):
            ast.parse(value.decode(), filename=name, feature_version=(3, 9))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, value in sorted(files.items()):
            info = zipfile.ZipInfo(PREFIX + '/' + name, date_time=(2026, 12, 13, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, value)
    return {'file': str(destination), 'bytes': destination.stat().st_size,
            'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(),
            'manifest_sha256': digest, 'candidate_commit': commit, 'candidate_tree': tree,
            'test_count': count, 'archive_files': len(files),
            'database_operations': 0, 'mac_execution': 'not_performed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--test-count', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.test_count, args.output), indent=2))
