#!/usr/bin/env python3
"""Seal an exact continuation source tree and the unchanged original runtime."""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import stat
import subprocess
import zipfile

PREFIX = 'selqiro-teadete-kujunduse-jatk-20261212'
ORIGINAL_PREFIX = 'selqiro-teadete-kujundus-20261212'
DIRECTORY = 'scripts/releases/announcement_presentation_continue/'
MODULES = ('build_outputs', 'prior', 'verification', 'workflow')
ORIGINAL_NAMES = ('README.txt', 'git_guard.py', 'journal.py', 'manifest.json',
                  'reporting.py', 'support.py', 'uuenda.py', 'verification.py', 'workflow.py')
BASE = '3c92d96da20f8f2a8963a6368a3402dcf8049e1a'
CANDIDATE = '3b8b44432ec798912f04593b110615999787e270'
TREE = 'da0885d4392232bcf37561a7ec690b79952e5980'
BRANCH = 'work/teadete-vaade-20261212'
ORIGINAL_MANIFEST = 'd40278bc290d298233d5968c6b4ca5c489f16e127acf6d5abadac4515bb2cbcc'
ORIGINAL_REPORT = 'a472a3d9449c70eeaca7e5b79a484f9eb1bdc3798bf7530639f6deef4a2c850a'
ORIGINAL_ZIP = '5552eec3d8967f199e29184e33d68f9fc0b046d086e11a588850a6e7f1a242c4'


def git(repo, *args):
    result = subprocess.run(['/usr/bin/git', '--no-pager', '-C', str(repo),
        '-c', 'core.fsmonitor=false', *args], stdin=subprocess.DEVNULL,
        capture_output=True, timeout=30, check=False)
    if result.returncode != 0:
        raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
    return result.stdout


def original_files(path):
    path = Path(path)
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 256 * 1024:
        raise ValueError('ORIGINAL_ZIP_INVALID')
    if hashlib.sha256(path.read_bytes()).hexdigest() != ORIGINAL_ZIP:
        raise ValueError('ORIGINAL_ZIP_CHANGED')
    with zipfile.ZipFile(path) as archive:
        expected = {ORIGINAL_PREFIX + '/' + name for name in ORIGINAL_NAMES}
        if len(archive.infolist()) != len(expected) or set(archive.namelist()) != expected:
            raise ValueError('ORIGINAL_ARCHIVE_SCOPE_CHANGED')
        result = {}
        for info in archive.infolist():
            if not stat.S_ISREG(info.external_attr >> 16) or info.file_size > 1024 * 1024:
                raise ValueError('ORIGINAL_ARCHIVE_FILE_INVALID')
            result['original_runtime/' + info.filename.split('/', 1)[1]] = archive.read(info)
    if hashlib.sha256(result['original_runtime/manifest.json']).hexdigest() != ORIGINAL_MANIFEST:
        raise ValueError('ORIGINAL_MANIFEST_CHANGED')
    return result


def build(repo, source_ref, original_zip, destination):
    repo, destination = Path(repo).resolve(), Path(destination).resolve()
    if destination.exists() or destination.is_symlink():
        raise ValueError('PACKAGE_OUTPUT_ALREADY_EXISTS')
    source = git(repo, 'rev-parse', '--verify', source_ref + '^{commit}').decode().strip()
    git(repo, 'merge-base', '--is-ancestor', CANDIDATE, source)
    source_tree = git(repo, 'rev-parse', '--verify', source + '^{tree}').decode().strip()
    if git(repo, 'rev-parse', '--verify', CANDIDATE + '^{tree}').decode().strip() != TREE:
        raise ValueError('CANDIDATE_TREE_CHANGED')
    files = original_files(original_zip)
    for name in [leaf + '.py' for leaf in MODULES] + ['README.txt']:
        files[name] = git(repo, 'show', source + ':' + DIRECTORY + name)
    manifest = {'format': 'selqiro-announcement-presentation-continuation-package-v1',
        'original_manifest_sha256': ORIGINAL_MANIFEST, 'original_report_sha256': ORIGINAL_REPORT,
        'original_zip_sha256': ORIGINAL_ZIP, 'runtime_source_tree': source_tree,
        'base_commit': BASE, 'candidate_commit': CANDIDATE, 'candidate_tree': TREE,
        'candidate_branch': BRANCH, 'test_count': 43,
        'files': {name: hashlib.sha256(raw).hexdigest() for name, raw in sorted(files.items())}}
    raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'
    digest = hashlib.sha256(raw).hexdigest()
    entry = git(repo, 'show', source + ':' + DIRECTORY + 'bootstrap.py')
    if entry.count(b'@MANIFEST_SHA256@') != 1:
        raise ValueError('PACKAGE_ENTRY_TEMPLATE_INVALID')
    files.update({'manifest.json': raw, 'jatka.py': entry.replace(b'@MANIFEST_SHA256@', digest.encode())})
    for name, value in files.items():
        if len(value) > 1024 * 1024:
            raise ValueError('PACKAGE_FILE_TOO_LARGE')
        if name.endswith('.py'):
            ast.parse(value.decode(), filename=name, feature_version=(3, 9))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, value in sorted(files.items()):
            info = zipfile.ZipInfo(PREFIX + '/' + name, date_time=(2026, 12, 12, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, value)
    return {'file': str(destination), 'bytes': destination.stat().st_size,
        'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(),
        'manifest_sha256': digest, 'runtime_source_commit': source, 'runtime_source_tree': source_tree,
        'candidate_commit': CANDIDATE, 'candidate_tree': TREE, 'archive_files': len(files),
        'application_tests_to_repeat': 0, 'fresh_build_required': True,
        'source_install_operations': 0, 'database_operations': 0, 'mac_execution': 'not_performed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--source-ref', default='HEAD')
    parser.add_argument('--original-zip', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.source_ref, args.original_zip, args.output), indent=2))
