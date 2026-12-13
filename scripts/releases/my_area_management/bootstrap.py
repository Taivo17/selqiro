#!/usr/bin/env python3
"""Sealed entry point; no imports from the user's working directory."""
import hashlib
import json
from pathlib import Path
import re
import sys
import types

MANIFEST_SHA256 = '@MANIFEST_SHA256@'
MODULES = ('support', 'supervision', 'reporting', 'journal', 'git_guard', 'build_outputs',
           'verification', 'cli', 'database_protocol', 'database', 'workflow')
SUPERVISOR_MODULES = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')
NAMESPACE = 'selqiro_my_area_management_'


def load_verified(root):
    path = root / 'manifest.json'
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 65536:
        raise ValueError('PACKAGE_MANIFEST_INVALID')
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != MANIFEST_SHA256:
        raise ValueError('PACKAGE_MANIFEST_CHANGED')
    manifest = json.loads(raw)
    if set(manifest) != {'format', 'base_commit', 'candidate_commit', 'candidate_tree', 'candidate_branch', 'test_count', 'files'}:
        raise ValueError('PACKAGE_MANIFEST_INVALID')
    names = {name + '.py' for name in MODULES} | {'README.txt'}
    names |= {'supervisor_runtime/' + name + '.py' for name in SUPERVISOR_MODULES}
    names |= {'database/' + name for name in DATABASE_FILES}
    if set(manifest['files']) != names:
        raise ValueError('PACKAGE_FILE_SCOPE_CHANGED')
    contents = {}
    for name in sorted(names):
        path = root / name
        if path.is_symlink() or path.resolve() != path or not path.is_file() or path.stat().st_size > 2 * 1024 * 1024:
            raise ValueError('PACKAGE_FILE_INVALID')
        contents[name] = path.read_bytes()
        if hashlib.sha256(contents[name]).hexdigest() != manifest['files'][name]:
            raise ValueError('PACKAGE_FILE_CHANGED')

    def module(fullname, filename):
        value = types.ModuleType(fullname)
        value.__file__ = str(root / filename)
        sys.modules[fullname] = value
        exec(compile(contents[filename], value.__file__, 'exec'), value.__dict__)
        return value

    support = module(NAMESPACE + 'support', 'support.py')
    # These five files are the unchanged supervisor already observed on this Mac.
    sys.modules['selqiro_profile_announcements_support'] = support
    for name in SUPERVISOR_MODULES:
        module('selqiro_profile_announcements_' + name, 'supervisor_runtime/' + name + '.py')
    for name in MODULES[1:]:
        module(NAMESPACE + name, name + '.py')
    if (manifest['format'] != 'selqiro-my-area-management-package-v1' or manifest['base_commit'] != support.BASE
            or manifest['candidate_branch'] != support.BRANCH or type(manifest['test_count']) is not int
            or not 1 <= manifest['test_count'] <= 500 or not all(re.fullmatch('[0-9a-f]{40}', manifest[key])
                for key in ('candidate_commit', 'candidate_tree'))):
        raise ValueError('PACKAGE_RELEASE_BINDING_INVALID')
    return manifest, sys.modules[NAMESPACE + 'workflow'], {name: contents['database/' + name] for name in DATABASE_FILES}


if __name__ == '__main__':
    try:
        manifest, workflow, database_files = load_verified(Path(__file__).resolve().parent)
    except Exception:
        print('STOP: PACKAGE_VERIFICATION_FAILED')
        print('Raportit ei loodud. Saada STOP-rida.')
        sys.exit(1)
    sys.exit(workflow.main(manifest, MANIFEST_SHA256, database_files))
