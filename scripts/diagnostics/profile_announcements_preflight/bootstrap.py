#!/usr/bin/env python3
"""Sealed entry for the stopped profile-announcement preflight diagnostic."""
import hashlib
import json
import os
from pathlib import Path
import stat
import sys
import types

EXPECTED_MANIFEST_SHA256 = '@MANIFEST_SHA256@'
INPUT_REPORT_SHA256 = '492f38c0575b0d0307df7b6eb9f9e3ebd1283cd93de1a4a01332928e980c7570'
MODULES = ('support', 'reporting', 'process_snapshot', 'process_cleanup', 'error_summary',
           'transport', 'journal', 'parser', 'binding', 'workflow')
PAYLOAD = {name + '.py' for name in MODULES} | {
    'diagnostic.sql', 'expected-contract.json', 'README.txt', 'reused-helpers.json'}


def need(condition):
    if not condition:
        raise ValueError('PACKAGE_NOT_CONFIRMED')


def regular(path, maximum):
    before = path.lstat()
    need(path.is_absolute() and path.resolve(strict=True) == path
         and stat.S_ISREG(before.st_mode) and before.st_uid == os.getuid()
         and not before.st_mode & 0o022 and 0 <= before.st_size <= maximum)
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    try:
        opened = os.fstat(fd)
        identity = lambda value: (value.st_dev, value.st_ino, value.st_size, value.st_mtime_ns, value.st_ctime_ns)
        need(identity(before) == identity(opened))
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


def verify_package(root, expected_digest):
    info = root.lstat()
    need(root.is_absolute() and root.resolve(strict=True) == root and stat.S_ISDIR(info.st_mode)
         and info.st_uid == os.getuid() and not info.st_mode & 0o022)
    raw = regular(root / 'manifest.json', 32768)
    need(hashlib.sha256(raw).hexdigest() == expected_digest)
    manifest = json.loads(raw, object_pairs_hook=unique)
    need(type(manifest) is dict and set(manifest) == {'format', 'input_report_sha256', 'files'}
         and manifest['format'] == 'selqiro-announcement-preflight-diagnostic-package-v1'
         and manifest['input_report_sha256'] == INPUT_REPORT_SHA256
         and type(manifest['files']) is dict and set(manifest['files']) == PAYLOAD)
    files = {'manifest.json': raw}
    for name in sorted(PAYLOAD):
        pin = manifest['files'][name]
        need(type(pin) is dict and set(pin) == {'bytes', 'sha256'} and type(pin['bytes']) is int
             and 0 < pin['bytes'] <= 250000)
        data = regular(root / name, pin['bytes'])
        need(len(data) == pin['bytes'] and hashlib.sha256(data).hexdigest() == pin['sha256'])
        files[name] = data
    return files


def load_modules(root, files):
    for name in MODULES:
        qualified = 'selqiro_announcement_diagnostic_' + name
        need(qualified not in sys.modules)
        module = types.ModuleType(qualified)
        module.__file__ = str(root / (name + '.py'))
        sys.modules[qualified] = module
        exec(compile(files[name + '.py'], module.__file__, 'exec'), module.__dict__)
    return sys.modules['selqiro_announcement_diagnostic_workflow']


def main():
    if sys.argv[1:] in (['--help'], ['-h']):
        print('Selqiro profiiliteadete eelkontroll: üks ainult lugemise päring.')
        print('Käivita: python3 -I -B loe_seis.py')
        print('Sama paketi uuesti käivitamisel väljastatakse sama jooksu raport.')
        return 0
    if sys.argv[1:]:
        print('STOP: ARGUMENTS_NOT_ALLOWED', flush=True)
        return 2
    if sys.version_info < (3, 9) or not sys.flags.isolated or not sys.dont_write_bytecode:
        print('STOP: PYTHON_ISOLATED_MODE_REQUIRED', flush=True)
        return 2
    try:
        root = Path(__file__).absolute().parent
        files = verify_package(root, EXPECTED_MANIFEST_SHA256)
        workflow = load_modules(root, files)
    except Exception:
        print('STOP: PACKAGE_NOT_CONFIRMED', flush=True)
        print('Kontrollpäringut ei käivitatud. Saada ülal olev STOP-rida.', flush=True)
        return 2
    return workflow.run(root, files)


if __name__ == '__main__':
    raise SystemExit(main())
