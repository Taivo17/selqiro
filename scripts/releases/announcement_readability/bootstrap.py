#!/usr/bin/env python3
"""Sealed entry point; run with python3 -I -B uuenda.py --publish."""
import hashlib
import json
from pathlib import Path
import re
import sys
import types

MANIFEST_SHA256 = '@MANIFEST_SHA256@'
MODULES = ('support', 'reporting', 'journal', 'git_guard', 'build_outputs', 'verification', 'workflow')
NAMESPACE = 'selqiro_announcement_readability_'


def load_verified(root):
    raw = (root / 'manifest.json').read_bytes()
    if hashlib.sha256(raw).hexdigest() != MANIFEST_SHA256:
        raise ValueError('PACKAGE_MANIFEST_CHANGED')
    manifest = json.loads(raw)
    if set(manifest) != {'format', 'base_commit', 'candidate_commit', 'candidate_tree',
                         'candidate_branch', 'test_count', 'files'}:
        raise ValueError('PACKAGE_MANIFEST_INVALID')
    names = {name + '.py' for name in MODULES} | {'README.txt'}
    if set(manifest['files']) != names:
        raise ValueError('PACKAGE_FILE_SCOPE_CHANGED')
    contents = {}
    for name in sorted(names):
        path = root / name
        if not path.is_file() or path.is_symlink() or path.stat().st_size > 1024 * 1024:
            raise ValueError('PACKAGE_FILE_INVALID')
        contents[name] = path.read_bytes()
        if hashlib.sha256(contents[name]).hexdigest() != manifest['files'][name]:
            raise ValueError('PACKAGE_FILE_CHANGED')
    for name in MODULES:
        module = types.ModuleType(NAMESPACE + name)
        module.__file__ = str(root / (name + '.py'))
        sys.modules[module.__name__] = module
        exec(compile(contents[name + '.py'], module.__file__, 'exec'), module.__dict__)
    support = sys.modules[NAMESPACE + 'support']
    if (manifest['format'] != 'selqiro-announcement-readability-package-v1'
            or manifest['base_commit'] != support.BASE
            or manifest['candidate_branch'] != support.BRANCH
            or type(manifest['test_count']) is not int or not 1 <= manifest['test_count'] <= 200
            or not all(re.fullmatch('[0-9a-f]{40}', manifest[key])
                       for key in ('candidate_commit', 'candidate_tree'))):
        raise ValueError('PACKAGE_RELEASE_BINDING_INVALID')
    return manifest, sys.modules[NAMESPACE + 'workflow']


if __name__ == '__main__':
    try:
        package, workflow = load_verified(Path(__file__).resolve().parent)
    except Exception:
        print('STOP: PACKAGE_VERIFICATION_FAILED')
        print('Raportit ei loodud. Saada STOP-rida.')
        sys.exit(1)
    sys.exit(workflow.main(package, MANIFEST_SHA256))
