#!/usr/bin/env python3
"""Verify every continuation byte before loading the accepted release runtime."""
import hashlib
import json
from pathlib import Path
import re
import sys
import types

MANIFEST_SHA256 = '@MANIFEST_SHA256@'
NAMESPACE = 'selqiro_advertising_mobile_image_continue_'
OWN = ('settings', 'prior', 'source', 'workflow')
ACCEPTED = ('journal', 'verification', 'database_protocol', 'database')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')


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
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 128 * 1024:
        raise ValueError('PACKAGE_MANIFEST_INVALID')
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != MANIFEST_SHA256:
        raise ValueError('PACKAGE_MANIFEST_CHANGED')
    manifest = json.loads(raw, object_pairs_hook=unique)
    if set(manifest) != {'format', 'base_commit', 'remote_base_commit', 'candidate_commit',
            'candidate_tree', 'candidate_branch', 'test_count', 'original_manifest_sha256',
            'original_report_sha256', 'original_report_bytes', 'original_entry_sha256', 'delta', 'files'}:
        raise ValueError('PACKAGE_MANIFEST_INVALID')
    names = {name + '.py' for name in OWN} | {'README.txt', 'original-manifest.json'}
    names |= {'accepted/' + name + '.py' for name in ACCEPTED}
    names |= {'runtime/' + name + '.py' for name in REUSED}
    names |= {'supervisor_runtime/' + name + '.py' for name in SUPERVISOR}
    names |= {'database/' + name for name in DATABASE_FILES}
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
    if (manifest['format'] != 'selqiro-advertising-mobile-image-continuation-package-v1'
            or manifest['base_commit'] != settings.BASE
            or manifest['remote_base_commit'] != settings.REMOTE_BASE
            or manifest['candidate_branch'] != settings.BRANCH
            or manifest['test_count'] != settings.TEST_COUNT
            or manifest['original_manifest_sha256'] != settings.ORIGINAL_MANIFEST
            or manifest['original_report_sha256'] != settings.ORIGINAL_REPORT
            or manifest['original_report_bytes'] != settings.ORIGINAL_BYTES
            or not all(type(manifest[key]) is str and re.fullmatch('[0-9a-f]{40}', manifest[key])
                       for key in ('candidate_commit', 'candidate_tree'))
            or not re.fullmatch('[0-9a-f]{64}', manifest['original_entry_sha256'])):
        raise ValueError('PACKAGE_RELEASE_BINDING_INVALID')
    original_raw = contents['original-manifest.json']
    if hashlib.sha256(original_raw).hexdigest() != settings.ORIGINAL_MANIFEST:
        raise ValueError('ORIGINAL_MANIFEST_CHANGED')
    original = json.loads(original_raw, object_pairs_hook=unique)
    if (original.get('base_commit') != settings.REMOTE_BASE
            or original.get('candidate_commit') != settings.BASE
            or original.get('candidate_tree') != settings.BASE_TREE
            or original.get('test_count') != settings.TEST_COUNT):
        raise ValueError('ORIGINAL_LINEAGE_CHANGED')

    support = module('selqiro_my_area_management_support', 'runtime/support.py')
    for name in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT', 'TEST_FILES', 'ROUTES'):
        setattr(support, name, getattr(settings, name))
    sys.modules['selqiro_profile_announcements_support'] = support
    for name in SUPERVISOR:
        module('selqiro_profile_announcements_' + name, 'supervisor_runtime/' + name + '.py')
    for name in REUSED[1:]:
        module('selqiro_my_area_management_' + name, 'runtime/' + name + '.py')
    for name in ACCEPTED:
        module('selqiro_profile_news_' + name, 'accepted/' + name + '.py')
    for name in OWN[1:]:
        module(NAMESPACE + name, name + '.py')
    sys.modules[NAMESPACE + 'source'].validate_delta(manifest['delta'])
    return manifest, sys.modules[NAMESPACE + 'workflow'], {
        name: contents['database/' + name] for name in DATABASE_FILES}, original


if __name__ == '__main__':
    try:
        manifest, workflow, database_files, original = load_verified(Path(__file__).absolute().parent)
    except Exception:
        print('STOP: PACKAGE_VERIFICATION_FAILED')
        print('Raportit ei loodud. Saada STOP-rida.')
        sys.exit(1)
    sys.exit(workflow.main(manifest, MANIFEST_SHA256, database_files, original))
