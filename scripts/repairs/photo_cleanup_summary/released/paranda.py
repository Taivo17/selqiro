#!/usr/bin/env python3
"""Verify every byte before importing the SQL-only repair."""
import hashlib
import json
from pathlib import Path
import re
import sys
import types

MANIFEST_SHA256 = '7ec7040856bcb53bb5e3d5c7d8cbcbff2e7de43f9178ad0e89a541618b8c2b60'
BASE = '6f10bd2e1a4e6058451f693d84cb0c373069a8fb'
NAMESPACE = 'selqiro_photo_cleanup_summary_'
MODULES = ('parser', 'journal', 'context', 'database', 'workflow')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport')


def unique(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise ValueError('duplicate key')
        value[key] = item
    return value


def load_verified(root):
    if not root.is_absolute() or root.resolve() != root or root.is_symlink():
        raise ValueError('package directory')
    path = root / 'manifest.json'
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 65536:
        raise ValueError('manifest')
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != MANIFEST_SHA256:
        raise ValueError('manifest hash')
    manifest = json.loads(raw, object_pairs_hook=unique)
    if (set(manifest) != {'format', 'production_commit', 'files'}
            or manifest['format'] != 'selqiro-photo-cleanup-summary-package-v1'
            or manifest['production_commit'] != BASE):
        raise ValueError('manifest scope')
    names = {name + '.py' for name in MODULES}
    names |= {'runtime/' + name + '.py' for name in SUPERVISOR}
    names |= {'runtime/support.py', 'runtime/reporting.py', 'runtime/cli.py',
              'preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json',
              'reused-helpers.json', 'README.txt'}
    if set(manifest['files']) != names:
        raise ValueError('file scope')
    contents = {}
    for name in sorted(names):
        path, expected = root / name, manifest['files'][name]
        if (path.is_symlink() or path.resolve() != path or not path.is_file()
                or path.stat().st_size > 2 * 1024 * 1024
                or type(expected) is not str or not re.fullmatch('[0-9a-f]{64}', expected)):
            raise ValueError('file type')
        contents[name] = path.read_bytes()
        if hashlib.sha256(contents[name]).hexdigest() != expected:
            raise ValueError('file hash')

    def module(fullname, filename):
        item = types.ModuleType(fullname)
        item.__file__ = str(root / filename)
        sys.modules[fullname] = item
        exec(compile(contents[filename], item.__file__, 'exec'), item.__dict__)
        return item

    # These modules are byte-identical to the already completed 6f10bd2 release.
    support = module('selqiro_my_area_management_support', 'runtime/support.py')
    sys.modules['selqiro_profile_announcements_support'] = support
    module('selqiro_my_area_management_reporting', 'runtime/reporting.py')
    module('selqiro_my_area_management_cli', 'runtime/cli.py')
    for name in SUPERVISOR:
        module('selqiro_profile_announcements_' + name, 'runtime/' + name + '.py')
    for name in MODULES:
        module(NAMESPACE + name, name + '.py')
    return manifest, contents, sys.modules[NAMESPACE + 'workflow']


if __name__ == '__main__':
    try:
        manifest, contents, workflow = load_verified(Path(__file__).absolute().parent)
    except Exception:
        print('STOP: PACKAGE_VERIFICATION_FAILED')
        print('Raportit ei loodud. Saada STOP-rida.')
        sys.exit(1)
    sys.exit(workflow.main(manifest, MANIFEST_SHA256, contents))
