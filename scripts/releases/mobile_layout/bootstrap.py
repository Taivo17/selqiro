#!/usr/bin/env python3
"""Verify the complete mobile layout package before importing its runtime."""
import hashlib
import json
from pathlib import Path
import re
import sys
import types

MANIFEST_SHA256 = '@MANIFEST_SHA256@'
MODULES = ('settings', 'journal', 'verification', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
NAMESPACE = 'selqiro_mobile_layout_'


def unique(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise ValueError('PACKAGE_DUPLICATE_KEY')
        value[key] = item
    return value


def load_verified(root):
    if not root.is_absolute() or root.resolve() != root or root.is_symlink():
        raise ValueError('PACKAGE_DIRECTORY_INVALID')
    path = root / 'manifest.json'
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 65536:
        raise ValueError('PACKAGE_MANIFEST_INVALID')
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != MANIFEST_SHA256:
        raise ValueError('PACKAGE_MANIFEST_CHANGED')
    manifest = json.loads(raw, object_pairs_hook=unique)
    if set(manifest) != {'format', 'base_commit', 'candidate_commit', 'candidate_tree',
                         'candidate_branch', 'test_count', 'files'}:
        raise ValueError('PACKAGE_MANIFEST_INVALID')
    names = {name + '.py' for name in MODULES} | {'README.txt'}
    names |= {'runtime/' + name + '.py' for name in REUSED}
    names |= {'supervisor_runtime/' + name + '.py' for name in SUPERVISOR}
    if set(manifest['files']) != names:
        raise ValueError('PACKAGE_FILE_SCOPE_CHANGED')
    contents = {}
    for name in sorted(names):
        path = root / name
        if (path.is_symlink() or path.resolve() != path or not path.is_file()
                or path.stat().st_size > 2 * 1024 * 1024):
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

    settings = module(NAMESPACE + 'settings', 'settings.py')
    if (manifest['format'] != 'selqiro-mobile-layout-package-v1'
            or manifest['base_commit'] != settings.BASE or manifest['candidate_branch'] != settings.BRANCH
            or type(manifest['test_count']) is not int or not 1 <= manifest['test_count'] <= 500
            or not all(type(manifest[key]) is str and re.fullmatch('[0-9a-f]{40}', manifest[key])
                       for key in ('candidate_commit', 'candidate_tree'))):
        raise ValueError('PACKAGE_RELEASE_BINDING_INVALID')
    # Bind only these release constants before the unchanged modules import them.
    # The six runtime and five supervisor sources are never rewritten.
    support = module('selqiro_my_area_management_support', 'runtime/support.py')
    for name in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT', 'TEST_FILES', 'ROUTES'):
        setattr(support, name, getattr(settings, name))
    sys.modules['selqiro_profile_announcements_support'] = support
    for name in SUPERVISOR:
        module('selqiro_profile_announcements_' + name, 'supervisor_runtime/' + name + '.py')
    for name in REUSED[1:]:
        module('selqiro_my_area_management_' + name, 'runtime/' + name + '.py')
    for name in MODULES[1:]:
        module(NAMESPACE + name, name + '.py')
    return manifest, sys.modules[NAMESPACE + 'workflow']


if __name__ == '__main__':
    try:
        manifest, workflow = load_verified(Path(__file__).absolute().parent)
    except Exception:
        print('STOP: PACKAGE_VERIFICATION_FAILED')
        print('Raportit ei loodud. Saada STOP-rida.')
        sys.exit(1)
    sys.exit(workflow.main(manifest, MANIFEST_SHA256))
