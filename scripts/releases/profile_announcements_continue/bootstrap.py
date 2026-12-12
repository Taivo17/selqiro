#!/usr/bin/env python3
"""Sealed continuation for the exact stopped 12 December announcement install."""
import hashlib
import json
import os
from pathlib import Path
import platform
import pwd
import re
import stat
import sys
import types

MANIFEST_SHA256 = '@MANIFEST_SHA256@'
MODULES = ('support', 'reporting', 'journal', 'prior', 'source', 'database', 'workflow')
NAMESPACE = 'selqiro_profile_announcements_continue_'
FIXED = {'README.txt', 'css-equivalence.json', 'database/preflight.sql', 'database/apply.sql',
         'database/verify.sql', 'database/expected-contract.json', 'database/cli-pin.json'}


def need(condition):
    if not condition:
        raise ValueError('CONTINUATION_PACKAGE_NOT_CONFIRMED')


def regular(path, maximum):
    before = path.lstat()
    need(path.is_absolute() and path.resolve(strict=True) == path and stat.S_ISREG(before.st_mode)
         and before.st_uid == os.getuid() and not before.st_mode & 0o022 and before.st_size <= maximum)
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    try:
        opened = os.fstat(fd)
        identity = lambda value: (value.st_dev, value.st_ino, value.st_size,
                                  value.st_mtime_ns, value.st_ctime_ns, value.st_mode)
        need(identity(opened) == identity(before))
        with os.fdopen(fd, 'rb', closefd=False) as stream:
            raw = stream.read(maximum + 1)
        need(len(raw) == opened.st_size and identity(opened) == identity(os.fstat(fd))
             and identity(opened) == identity(path.lstat()))
        return raw
    finally:
        os.close(fd)


def unique(pairs):
    result = {}
    for key, value in pairs:
        need(key not in result)
        result[key] = value
    return result


def load_package(root, expected_digest=MANIFEST_SHA256):
    info = root.lstat()
    need(root.is_absolute() and root.resolve(strict=True) == root and stat.S_ISDIR(info.st_mode)
         and info.st_uid == os.getuid() and not info.st_mode & 0o022)
    raw = regular(root / 'manifest.json', 2 * 1024 * 1024)
    need(hashlib.sha256(raw).hexdigest() == expected_digest)
    manifest = json.loads(raw, object_pairs_hook=unique)
    need(type(manifest) is dict and manifest.get('format') ==
         'selqiro-profile-announcements-continuation-package-v1')
    runtime = manifest.get('runtime_sha256')
    fixed = manifest.get('fixed_sha256')
    need(type(runtime) is dict and set(runtime) == {name + '.py' for name in MODULES}
         and type(fixed) is dict and set(fixed) == FIXED)
    files = {'manifest.json': raw, 'jatka.py': regular(root / 'jatka.py', 65536)}

    def pinned(name, digest):
        need(type(name) is str and name and '\\' not in name and not name.startswith('/')
             and all(part not in ('', '.', '..', '.git', '.next', 'node_modules')
                     and not part.startswith('.env') for part in name.split('/'))
             and type(digest) is str and re.fullmatch('[0-9a-f]{64}', digest))
        data = regular(root / name, 32 * 1024 * 1024)
        need(hashlib.sha256(data).hexdigest() == digest)
        files[name] = data
        return data

    for name, digest in {**runtime, **fixed}.items():
        pinned(name, digest)
    values = manifest.get('payload')
    need(type(values) is list and 1 <= len(values) <= 200)
    rows, seen = [], set()
    for row in values:
        need(type(row) is dict and set(row) == {'path', 'old_sha256', 'new_sha256', 'mode'}
             and type(row['path']) is str and row['path'] not in seen and row['mode'] == 0o644)
        seen.add(row['path'])
        rows.append((row, pinned('payload/' + row['path'], row['new_sha256'])))
    loaded = {}
    for name in MODULES:
        qualified = NAMESPACE + name
        need(qualified not in sys.modules)
        module = types.ModuleType(qualified)
        module.__file__ = str(root / (name + '.py'))
        sys.modules[qualified] = module
        exec(compile(files[name + '.py'], module.__file__, 'exec'), module.__dict__)
        loaded[qualified] = module
    support = loaded[NAMESPACE + 'support']
    need(manifest.get('base') == support.BASE and manifest.get('base_tree') == support.BASE_TREE
         and manifest.get('original_manifest_sha256') == support.ORIGINAL_MANIFEST_SHA256
         and manifest.get('original_report_sha256') == support.ORIGINAL_REPORT_SHA256
         and manifest.get('diagnostic_manifest_sha256') == support.DIAGNOSTIC_MANIFEST_SHA256
         and manifest.get('diagnostic_report_sha256') == support.DIAGNOSTIC_REPORT_SHA256
         and re.fullmatch('[0-9a-f]{40}', manifest.get('target_tree', ''))
         and all(support.non_app_delta(row['path']) for row, _ in rows))
    css = support.parse_json(files['css-equivalence.json'], 2 * 1024 * 1024)
    need(css.get('format') == 'selqiro-profile-announcements-continuation-css-v1'
         and css.get('passed') is True
         and css.get('before_tree') == 'a6056bde7a0758200ba2f1e7bf78a728e3abd635'
         and css.get('after_tree') == manifest['target_tree']
         and re.fullmatch('[0-9a-f]{64}', css.get('original_css_sha256', ''))
         and css.get('original_css_sha256') == css.get('continuation_css_sha256'))
    package = {'root': root, 'files': files, 'rows': rows, 'release_id': expected_digest,
        'target_tree': manifest['target_tree'], 'commit_scope': manifest['commit_scope'],
        'css_proof': css, 'publish_requested': True,
        'database_files': {name.removeprefix('database/'): files[name]
                           for name in FIXED if name.startswith('database/')}}
    # SQL source rows must be the same bytes actually sent to the database.
    data_rows = {row['path']: data for row, data in rows}
    for name in ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json'):
        need(data_rows.get('supabase/releases/profile-announcements-v1/' + name)
             == package['database_files'][name])
    return loaded, package


def main():
    if sys.argv[1:] in (['--help'], ['-h']):
        print('Selqiro profiiliteadete jätk: säilitab varem läbitud testid ja build’i.')
        print('Käivita: python3 -I -B jatka.py --publish')
        return 0
    modules, saved, home = None, None, None
    stale, code = False, 0
    try:
        if sys.argv[1:] != ['--publish']:
            raise RuntimeError('USE_EXACT_PUBLISH_COMMAND')
        if sys.version_info < (3, 9) or not sys.flags.isolated or not sys.dont_write_bytecode:
            raise RuntimeError('PYTHON_ISOLATED_MODE_REQUIRED')
        if platform.system() != 'Darwin' or platform.machine().lower() != 'arm64':
            raise RuntimeError('TAIVO_MAC_ARM64_REQUIRED')
        home = Path(pwd.getpwuid(os.getuid()).pw_dir)
        if home != Path('/Users/taivo') or os.getuid() != os.geteuid():
            raise RuntimeError('TAIVO_HOME_REQUIRED')
        modules, package = load_package(Path(__file__).absolute().parent)
        result, saved = modules[NAMESPACE + 'workflow'].run(home, package)
        print('VALMIS: rakenduse testid ja build on säilitatud, parandatud SQL ning eraldi SQL-kinnitus ja commit/push kinnitatud.', flush=True)
        print('Commit: ' + result['commit'], flush=True)
        print('Verceli Ready / Production ja profiiliteadete tegelik toimimine kinnitatakse selle commit’i järel.', flush=True)
    except BaseException as error:
        code = 1
        failure = getattr(error, 'code', None)
        if failure is None:
            failure = str(error) if re.fullmatch('[A-Z][A-Z0-9_]{0,95}', str(error)) else 'CONTINUATION_LOCAL_ERROR'
        saved = getattr(error, 'saved_report', None)
        stale = bool(getattr(error, 'report_is_stale', False))
        print('STOP: ' + failure, flush=True)
    if saved is not None and modules is not None:
        try:
            modules[NAMESPACE + 'reporting'].publish_report(saved, home / 'Downloads',
                'selqiro-profiili-teadete-jatk-20261212-raport', possibly_stale=stale)
        except BaseException:
            print('Raporti üleandmine ei õnnestunud. Saada STOP-rida; päevikud säilivad.', flush=True)
            code = 1
    else:
        print('Selle käivituse saadetavat raportit ei loodud. Saada ülal olev STOP-rida.', flush=True)
    return code


if __name__ == '__main__':
    raise SystemExit(main())
