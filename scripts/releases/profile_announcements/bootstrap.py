#!/usr/bin/env python3
"""Selqiro profiiliteadete lähtekoodi ja andmebaasi paigaldaja."""
import argparse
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

MANIFEST_SHA256 = '__MANIFEST_SHA256__'
RELEASE_CONFIG = '__RELEASE_CONFIG__'
NAMESPACE = 'selqiro_profile_announcements_'
MODULE_FILES = ('support', 'reporting', 'process_snapshot', 'process_cleanup', 'error_summary',
    'transport', 'journal', 'runtime_check', 'git_command', 'git_checks', 'dependencies',
    'release_scope', 'local_checks', 'source_stage', 'cli', 'database_protocol', 'database', 'workflow')
FIXED_NAMES = frozenset(('accepted-inventory.json', 'accepted-dependencies.json', 'local-checks.json',
    'database/preflight.sql', 'database/apply.sql', 'database/verify.sql',
    'database/expected-contract.json', 'database/cli-pin.json'))
BASE = '22a9e04f7ce51d81cfaa0fe457c567945ac03148'
TREE = '721043a84053fc0f846d70b8f876ae5e88da1b9c'
INPUT_REPORT_SHA256 = 'bb41a730d6c9a50fe28ede37313b85684a1c891846f4afe99028b7abe65ba3cd'


def need(value, code):
    if not value:
        raise RuntimeError(code)


def regular(path, maximum):
    cursor = Path(path.anchor)
    for part in path.parts[1:]:
        cursor /= part
        need(not cursor.is_symlink(), 'SYMLINK_PATH_REJECTED')
    before = path.lstat()
    need(stat.S_ISREG(before.st_mode) and before.st_size <= maximum, 'INVALID_PACKAGE_FILE')
    descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(descriptor, 'rb') as handle:
        opened = os.fstat(handle.fileno())
        need((before.st_dev, before.st_ino) == (opened.st_dev, opened.st_ino)
             and opened.st_size <= maximum, 'PACKAGE_CHANGED_DURING_READ')
        data = handle.read(maximum + 1)
        after = os.fstat(handle.fileno())
    need(len(data) == opened.st_size and len(data) <= maximum
         and (opened.st_size, opened.st_mtime_ns, opened.st_ctime_ns)
         == (after.st_size, after.st_mtime_ns, after.st_ctime_ns), 'PACKAGE_CHANGED_DURING_READ')
    return data


def strict_json(raw):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            need(key not in result, 'DUPLICATE_PACKAGE_KEY')
            result[key] = value
        return result
    def invalid(_):
        raise RuntimeError('PACKAGE_JSON_INVALID')
    try:
        return json.loads(raw, object_pairs_hook=unique, parse_constant=invalid)
    except (ValueError, UnicodeError, RecursionError):
        raise RuntimeError('PACKAGE_JSON_INVALID') from None


def load_verified(package):
    need(re.fullmatch('[0-9a-f]{64}', MANIFEST_SHA256)
         and type(RELEASE_CONFIG) is dict, 'PACKAGE_NOT_SEALED')
    raw = regular(package / 'manifest.json', 2 * 1024 * 1024)
    need(hashlib.sha256(raw).hexdigest() == MANIFEST_SHA256, 'MANIFEST_HASH_MISMATCH')
    manifest = strict_json(raw)
    need(type(manifest) is dict and set(manifest) == {'format', 'runtime_sha256', 'fixed_sha256',
         'payload', 'artifacts_sha256', 'target_tree'}
         and manifest['format'] == 'selqiro-profile-announcements-package-v1'
         and manifest['target_tree'] == RELEASE_CONFIG['target_tree'], 'PACKAGE_MANIFEST_INVALID')

    def read_pin(name, digest, maximum=2 * 1024 * 1024):
        need(type(name) is str and name and '\\' not in name and '\0' not in name
             and not name.startswith('/') and all(part not in ('', '.', '..', '.git')
             for part in name.split('/')), 'PACKAGE_PATH_INVALID')
        need(type(digest) is str and re.fullmatch('[0-9a-f]{64}', digest), 'PACKAGE_PIN_INVALID')
        data = regular(package.joinpath(*name.split('/')), maximum)
        need(hashlib.sha256(data).hexdigest() == digest, 'PACKAGE_FILE_CHANGED')
        return data

    pins = manifest['runtime_sha256']
    need(type(pins) is dict and set(pins) == {n + '.py' for n in MODULE_FILES}, 'RUNTIME_SCOPE_INVALID')
    snapshots = {name: read_pin(name, digest) for name, digest in pins.items()}
    fixed = manifest['fixed_sha256']
    need(type(fixed) is dict and set(fixed) == FIXED_NAMES, 'FIXED_SCOPE_INVALID')
    fixed_bytes = {name: read_pin(name, digest) for name, digest in fixed.items()}
    inventory = strict_json(fixed_bytes['accepted-inventory.json'])
    need(type(inventory) is dict and inventory.get('format') == 'selqiro-accepted-source-inventory-v1'
         and inventory.get('commit_from_report') == BASE and inventory.get('tree_oid') == TREE
         and inventory.get('source_count') == RELEASE_CONFIG['source_count']
         and type(inventory.get('files')) is dict and len(inventory['files']) == inventory['source_count']
         and inventory.get('evidence_boundary', {}).get('execution_report_sha256') == INPUT_REPORT_SHA256,
         'ACCEPTED_INVENTORY_INVALID')
    for name, row in inventory['files'].items():
        need(type(name) is str and type(row) is dict and set(row) == {'mode', 'blob', 'sha256'}
             and row['mode'] in ('100644', '100755') and type(row['blob']) is str
             and re.fullmatch('[0-9a-f]{40}', row['blob']) and type(row['sha256']) is str
             and re.fullmatch('[0-9a-f]{64}', row['sha256']), 'ACCEPTED_INVENTORY_ROW_INVALID')
    rows = manifest['payload']
    need(type(rows) is list and 1 <= len(rows) <= 500, 'PAYLOAD_SCOPE_INVALID')
    payload, names = [], set()
    for row in rows:
        need(type(row) is dict and set(row) == {'path', 'old_sha256', 'new_sha256', 'mode'}, 'PAYLOAD_ROW_INVALID')
        name = row['path']
        need(type(name) is str and name not in names and name in RELEASE_CONFIG['payload_files']
             and (name == 'next.config.ts' or name.startswith(('tests/', 'docs/', 'app/', 'src/', 'components/', 'scripts/', 'supabase/')))
             and not any(part.startswith('.env') for part in name.split('/'))
             and type(row['mode']) is int and row['mode'] == 0o644, 'PAYLOAD_RELEASE_SCOPE_INVALID')
        names.add(name)
        old = inventory['files'].get(name)
        need(row['old_sha256'] == [old['sha256'] if old else None] and (not old or old['mode'] == '100644')
             and row['new_sha256'] not in row['old_sha256'], 'PAYLOAD_BASELINE_INVALID')
        if row['new_sha256'] is None:
            need(old is not None, 'PAYLOAD_DELETION_INVALID')
            data = None
        else:
            data = read_pin('payload/' + name, row['new_sha256'], 32 * 1024 * 1024)
        payload.append((row, data))
    need(names == set(RELEASE_CONFIG['payload_files']), 'PAYLOAD_EXACT_SCOPE_MISMATCH')
    artifacts = manifest['artifacts_sha256']
    need(type(artifacts) is dict and 1 <= len(artifacts) <= 128, 'ARTIFACT_SCOPE_INVALID')
    for name, digest in artifacts.items():
        need(name not in set(pins) | FIXED_NAMES | {'uuenda.py', 'manifest.json'}
             and not name.startswith('payload/'), 'ARTIFACT_SCOPE_OVERLAP')
        read_pin(name, digest, 32 * 1024 * 1024)
    checks = strict_json(fixed_bytes['local-checks.json'])
    need(checks == RELEASE_CONFIG['checks'] and checks.get('app_tests_required') is True
         and set(checks['test_commands']) == {'profile_announcements'}, 'LOCAL_CHECK_CONTRACT_INVALID')
    dependencies = strict_json(fixed_bytes['accepted-dependencies.json'])
    need(type(dependencies) is dict and dependencies.get('format') == 'selqiro-installed-security-dependencies-v1',
         'ACCEPTED_DEPENDENCIES_INVALID')
    loaded = {}
    for short in MODULE_FILES:
        name = NAMESPACE + short
        need(name not in sys.modules, 'PRELOADED_HELPER_REFUSED')
        module = types.ModuleType(name)
        module.__file__ = str(package / (short + '.py'))
        sys.modules[name] = module
        exec(compile(snapshots[short + '.py'], module.__file__, 'exec'), module.__dict__)
        loaded[name] = module
        if short == 'support':
            module.SOURCE_COUNT = module.BASE_INDEX_ENTRIES = inventory['source_count']
    for path in set(inventory['files']) | names:
        loaded[NAMESPACE + 'support'].safe_path(package / 'payload', path)
    database_files = {name.removeprefix('database/'): data for name, data in fixed_bytes.items()
                      if name.startswith('database/')}
    loaded[NAMESPACE + 'database_protocol'].contract(database_files['expected-contract.json'])
    result = {'inventory': inventory, 'dependencies': dependencies, 'checks': checks,
        'package_path': package, 'release_id': MANIFEST_SHA256, 'rows': payload,
        'guards': {p: r['sha256'] for p, r in inventory['files'].items() if p not in names},
        'inputs_sha256': MANIFEST_SHA256, 'database_files': database_files,
        'target_tree': manifest['target_tree']}
    loaded[NAMESPACE + 'database'].release_binding(result)
    return loaded, result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--publish', action='store_true',
        help='Paigalda, testi ja koosta lähtekood; kontrolli SQL paigaldust; seejärel commit/push.')
    if sys.argv[1:] in (['--help'], ['-h']):
        parser.print_help()
        return 0
    modules, home, saved, stale, reveal, code = None, None, None, False, True, 0
    try:
        need(sys.argv[1:] == ['--publish'], 'USE_EXACT_PUBLISH_COMMAND')
        need(sys.version_info >= (3, 9), 'PYTHON_3_9_REQUIRED')
        need(sys.flags.isolated and sys.dont_write_bytecode, 'USE_PYTHON_ISOLATED_NO_BYTECODE')
        need(platform.system() == 'Darwin' and platform.machine().lower() == 'arm64', 'TAIVO_MAC_ARM64_REQUIRED')
        home = Path(pwd.getpwuid(os.getuid()).pw_dir)
        need(home == Path('/Users/taivo') and os.getuid() == os.geteuid(), 'TAIVO_HOME_REQUIRED')
        modules, package = load_verified(Path(__file__).absolute().parent)
        package['publish_requested'] = True
        result, saved = modules[NAMESPACE + 'workflow'].run(home, package, MANIFEST_SHA256)
        print('VALMIS: Profiiliteated paigaldatud; testid, värske build, eraldi SQL-kinnitus ning commit/push on kinnitatud.', flush=True)
        print('Commit: ' + result['commit'], flush=True)
        print('Verceli Ready / Production ja päris profiiliteadete kasutus kinnitatakse selle commit’i järel.', flush=True)
    except BaseException as error:
        code = 1
        failure = getattr(error, 'code', None)
        if failure is None:
            message = str(error)
            failure = message if re.fullmatch('[A-Z][A-Z0-9_]{0,127}', message) else 'INTERRUPTED' if isinstance(error, KeyboardInterrupt) else 'LOCAL_ERROR'
        saved = getattr(error, 'saved_report', None)
        stale = bool(getattr(error, 'report_is_stale', False))
        reveal = bool(getattr(error, 'reveal_report', True))
        print('STOP: ' + failure, flush=True)
    if saved is not None and modules is not None:
        try:
            modules[NAMESPACE + 'reporting'].publish_report(saved, home / 'Downloads',
                'selqiro-profiili-teated-20261212-raport', possibly_stale=stale, reveal=reveal)
        except BaseException:
            print('Raporti üleandmine ei õnnestunud. Saada STOP-rida; olemasolev päevik säilib.', flush=True)
            code = 1
    else:
        print('Selle käivituse saadetavat raportit ei loodud. Saada ülal olev STOP-rida.', flush=True)
    return code


if __name__ == '__main__':
    raise SystemExit(main())
