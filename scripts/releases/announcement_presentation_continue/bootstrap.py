#!/usr/bin/env python3
"""Sealed continuation entry; run with python3 -I -B jatka.py --publish."""
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import sys
import types

MANIFEST_SHA256 = '@MANIFEST_SHA256@'
FORMAT = 'selqiro-announcement-presentation-continuation-package-v1'
BASE = '3c92d96da20f8f2a8963a6368a3402dcf8049e1a'
CANDIDATE = '3b8b44432ec798912f04593b110615999787e270'
TREE = 'da0885d4392232bcf37561a7ec690b79952e5980'
BRANCH = 'work/teadete-vaade-20261212'
ORIGINAL_MANIFEST = 'd40278bc290d298233d5968c6b4ca5c489f16e127acf6d5abadac4515bb2cbcc'
ORIGINAL_REPORT = 'a472a3d9449c70eeaca7e5b79a484f9eb1bdc3798bf7530639f6deef4a2c850a'
ORIGINAL_ZIP = '5552eec3d8967f199e29184e33d68f9fc0b046d086e11a588850a6e7f1a242c4'
ORIGINAL_NAMES = ('README.txt', 'git_guard.py', 'journal.py', 'manifest.json',
                  'reporting.py', 'support.py', 'uuenda.py', 'verification.py', 'workflow.py')
MODULES = ('build_outputs', 'prior', 'verification', 'workflow')
NAMESPACE = 'selqiro_announcement_presentation_continue_'


def _read(root, name):
    path = root / name
    if path.parent.resolve() != path.parent:
        raise ValueError('PACKAGE_DIRECTORY_INVALID')
    before = path.lstat()
    if not stat.S_ISREG(before.st_mode) or before.st_size > 1024 * 1024:
        raise ValueError('PACKAGE_FILE_INVALID')
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(fd, 'rb') as stream:
        opened = os.fstat(stream.fileno())
        if (opened.st_dev, opened.st_ino) != (before.st_dev, before.st_ino):
            raise ValueError('PACKAGE_FILE_CHANGED')
        raw = stream.read(1024 * 1024 + 1)
    after = path.lstat()
    if (len(raw) > 1024 * 1024 or
            (after.st_dev, after.st_ino, after.st_size, after.st_mtime_ns) !=
            (before.st_dev, before.st_ino, before.st_size, before.st_mtime_ns)):
        raise ValueError('PACKAGE_FILE_CHANGED')
    return raw


def load_verified(root):
    root = Path(root)
    if not root.is_absolute() or root.resolve() != root or not root.is_dir():
        raise ValueError('PACKAGE_DIRECTORY_INVALID')
    raw = _read(root, 'manifest.json')
    if hashlib.sha256(raw).hexdigest() != MANIFEST_SHA256:
        raise ValueError('PACKAGE_MANIFEST_CHANGED')
    manifest = json.loads(raw)
    keys = {'format', 'original_manifest_sha256', 'original_report_sha256',
            'original_zip_sha256', 'runtime_source_tree', 'base_commit', 'candidate_commit',
            'candidate_tree', 'candidate_branch', 'test_count', 'files'}
    if (set(manifest) != keys or manifest['format'] != FORMAT
            or manifest['original_manifest_sha256'] != ORIGINAL_MANIFEST
            or manifest['original_report_sha256'] != ORIGINAL_REPORT
            or manifest['original_zip_sha256'] != ORIGINAL_ZIP
            or manifest['base_commit'] != BASE or manifest['candidate_commit'] != CANDIDATE
            or manifest['candidate_tree'] != TREE or manifest['candidate_branch'] != BRANCH
            or type(manifest['test_count']) is not int or manifest['test_count'] != 43
            or not isinstance(manifest['runtime_source_tree'], str)
            or not re.fullmatch('[0-9a-f]{40}', manifest['runtime_source_tree'])):
        raise ValueError('PACKAGE_RELEASE_BINDING_INVALID')
    names = {name + '.py' for name in MODULES} | {'README.txt'}
    names |= {'original_runtime/' + name for name in ORIGINAL_NAMES}
    if not isinstance(manifest['files'], dict) or set(manifest['files']) != names:
        raise ValueError('PACKAGE_FILE_SCOPE_CHANGED')
    contents = {}
    for name in sorted(names):
        contents[name] = _read(root, name)
        if hashlib.sha256(contents[name]).hexdigest() != manifest['files'][name]:
            raise ValueError('PACKAGE_FILE_CHANGED')
    if hashlib.sha256(contents['original_runtime/manifest.json']).hexdigest() != ORIGINAL_MANIFEST:
        raise ValueError('ORIGINAL_PACKAGE_MANIFEST_CHANGED')
    # Execute the exact original loader only after verifying every new and old
    # file. Its non-main import defines functions; it never starts the old runner.
    original = types.ModuleType(NAMESPACE + 'original_bootstrap')
    original.__file__ = str(root / 'original_runtime/uuenda.py')
    exec(compile(contents['original_runtime/uuenda.py'], original.__file__, 'exec'), original.__dict__)
    original_manifest, _ = original.load_verified(root / 'original_runtime')
    for key in ('base_commit', 'candidate_commit', 'candidate_tree', 'candidate_branch', 'test_count'):
        if original_manifest[key] != manifest[key]:
            raise ValueError('ORIGINAL_PACKAGE_RELEASE_CHANGED')
    for name in MODULES:
        module = types.ModuleType(NAMESPACE + name)
        module.__file__ = str(root / (name + '.py'))
        sys.modules[module.__name__] = module
        exec(compile(contents[name + '.py'], module.__file__, 'exec'), module.__dict__)
    return manifest, original_manifest, sys.modules[NAMESPACE + 'workflow']


if __name__ == '__main__':
    try:
        package, original_package, workflow = load_verified(Path(__file__).resolve().parent)
    except Exception:
        print('STOP: CONTINUATION_PACKAGE_VERIFICATION_FAILED')
        print('Raportit ei loodud. Saada STOP-rida.')
        sys.exit(1)
    sys.exit(workflow.main(package, MANIFEST_SHA256, original_package))
