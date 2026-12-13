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
FORMAT = 'selqiro-announcement-readability-continuation-package-v1'
BASE = '3b8b44432ec798912f04593b110615999787e270'
CANDIDATE = 'a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26'
TREE = 'e9e4869da5e82a6723400ffb87ecec2645ca2e77'
BRANCH = 'work/teadete-loetavus-20261213'
ORIGINAL_MANIFEST = '0e35b46a016b39618d047054b2f23fd4d82bbaf7c97a920109f6741b6f7231dd'
ORIGINAL_REPORT = '75f5bec991c528fd68676ec02d296b0d01cbd201267c28cc31a99912da15d175'
ORIGINAL_REPORT_BYTES = 69006
ORIGINAL_ZIP = '1f02f260845176acbdbd6b07133eba931658e8bb3b1724807d8ac2272369e964'
ORIGINAL_NAMES = ('README.txt', 'build_outputs.py', 'git_guard.py', 'journal.py',
                  'manifest.json', 'reporting.py', 'support.py', 'uuenda.py',
                  'verification.py', 'workflow.py')
SUPERVISOR_MODULES = ('process_snapshot', 'process_cleanup', 'error_summary',
                      'transport', 'runtime_check')
MODULES = ('supervisor_support', 'supervision', 'prior', 'verification', 'workflow')
NAMESPACE = 'selqiro_announcement_readability_continue_'


def _read(root, name):
    path = root / name
    if path.parent.resolve() != path.parent:
        raise ValueError('PACKAGE_DIRECTORY_INVALID')
    before = path.lstat()
    if not stat.S_ISREG(before.st_mode) or before.st_size > 1024 * 1024:
        raise ValueError('PACKAGE_FILE_INVALID')
    descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(descriptor, 'rb') as stream:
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


def _load(name, filename, raw):
    module = types.ModuleType(name)
    module.__file__ = str(filename)
    sys.modules[name] = module
    exec(compile(raw, module.__file__, 'exec'), module.__dict__)
    return module


def load_verified(root):
    root = Path(root)
    if not root.is_absolute() or root.resolve() != root or not root.is_dir():
        raise ValueError('PACKAGE_DIRECTORY_INVALID')
    raw = _read(root, 'manifest.json')
    if hashlib.sha256(raw).hexdigest() != MANIFEST_SHA256:
        raise ValueError('PACKAGE_MANIFEST_CHANGED')
    manifest = json.loads(raw)
    keys = {'format', 'original_manifest_sha256', 'original_report_sha256',
            'original_report_bytes', 'original_zip_sha256', 'runtime_source_tree',
            'base_commit', 'candidate_commit', 'candidate_tree', 'candidate_branch',
            'test_count', 'files'}
    if (set(manifest) != keys or manifest['format'] != FORMAT
            or manifest['original_manifest_sha256'] != ORIGINAL_MANIFEST
            or manifest['original_report_sha256'] != ORIGINAL_REPORT
            or type(manifest['original_report_bytes']) is not int
            or manifest['original_report_bytes'] != ORIGINAL_REPORT_BYTES
            or manifest['original_zip_sha256'] != ORIGINAL_ZIP
            or manifest['base_commit'] != BASE or manifest['candidate_commit'] != CANDIDATE
            or manifest['candidate_tree'] != TREE or manifest['candidate_branch'] != BRANCH
            or type(manifest['test_count']) is not int or manifest['test_count'] != 78
            or not isinstance(manifest['runtime_source_tree'], str)
            or not re.fullmatch('[0-9a-f]{40}', manifest['runtime_source_tree'])):
        raise ValueError('PACKAGE_RELEASE_BINDING_INVALID')
    names = {name + '.py' for name in MODULES} | {'README.txt'}
    names |= {'original_runtime/' + name for name in ORIGINAL_NAMES}
    names |= {'supervisor_runtime/' + name + '.py' for name in SUPERVISOR_MODULES}
    if not isinstance(manifest['files'], dict) or set(manifest['files']) != names:
        raise ValueError('PACKAGE_FILE_SCOPE_CHANGED')
    contents = {}
    for name in sorted(names):
        contents[name] = _read(root, name)
        if hashlib.sha256(contents[name]).hexdigest() != manifest['files'][name]:
            raise ValueError('PACKAGE_FILE_CHANGED')
    if hashlib.sha256(contents['original_runtime/manifest.json']).hexdigest() != ORIGINAL_MANIFEST:
        raise ValueError('ORIGINAL_PACKAGE_MANIFEST_CHANGED')
    # All executable bytes have been verified before any imported code runs.
    # The unchanged original loader defines its workflow but never invokes it.
    original = _load(NAMESPACE + 'original_bootstrap', root / 'original_runtime/uuenda.py',
                     contents['original_runtime/uuenda.py'])
    original_manifest, _ = original.load_verified(root / 'original_runtime')
    for key in ('base_commit', 'candidate_commit', 'candidate_tree', 'candidate_branch', 'test_count'):
        if original_manifest[key] != manifest[key]:
            raise ValueError('ORIGINAL_PACKAGE_RELEASE_CHANGED')
    _load('selqiro_profile_announcements_support', root / 'supervisor_support.py',
          contents['supervisor_support.py'])
    for name in SUPERVISOR_MODULES:
        filename = 'supervisor_runtime/' + name + '.py'
        _load('selqiro_profile_announcements_' + name, root / filename, contents[filename])
    supervision = _load(NAMESPACE + 'supervision', root / 'supervision.py', contents['supervision.py'])
    # The sealed original source stays unchanged; every runtime command binding
    # is replaced before any guard construction, process launch or workflow call.
    supervision.install_bindings()
    for name in ('prior', 'verification', 'workflow'):
        _load(NAMESPACE + name, root / (name + '.py'), contents[name + '.py'])
    return manifest, original_manifest, sys.modules[NAMESPACE + 'workflow']


if __name__ == '__main__':
    try:
        package, original_package, workflow = load_verified(Path(__file__).resolve().parent)
    except Exception:
        print('STOP: CONTINUATION_PACKAGE_VERIFICATION_FAILED')
        print('Raportit ei loodud. Saada STOP-rida.')
        sys.exit(1)
    sys.exit(workflow.main(package, MANIFEST_SHA256, original_package))
