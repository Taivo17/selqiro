"""Exact existing Mac target and pinned CLI; no login, download or repository write."""
import os
from pathlib import Path
import platform
import pwd
import re
import sys

from selqiro_follow_catalog_support import Stop, require, directory, fingerprint, parse_json, read_regular
from selqiro_follow_catalog_transport import process

EXPECTED_HOME = Path('/Users/taivo')
EXPECTED_REPOSITORY = EXPECTED_HOME / 'selqiro'
EXPECTED_ORIGIN = 'https://github.com/Taivo17/selqiro.git'
EXPECTED_HEAD = '1dacd60d804ad59947a2abb4ccc723617a03bd96'
EXPECTED_TREE = 'a05568e846962d3d1e970433738017285cd1f577'
EXPECTED_PROJECT = 'vyjletlmwoiwxsnsunlm'
PIN_CACHE = '.npm/_npx/aa8e5c70f9d8d161/node_modules'
PIN_ENTRY = '@supabase/cli-darwin-arm64/bin/supabase'
PIN_SIDECAR = '@supabase/cli-darwin-arm64/bin/supabase-go'
PIN_FILES = frozenset(('supabase/package.json', 'supabase/dist/supabase.js',
                       '@supabase/cli-darwin-arm64/package.json', PIN_ENTRY, PIN_SIDECAR))
GIT = '/usr/bin/git'


def inspect_platform():
    require(sys.version_info >= (3, 9), 'PYTHON_3_9_REQUIRED')
    require(platform.system() == 'Darwin' and platform.machine() == 'arm64', 'MAC_ARM64_REQUIRED')
    require(os.getuid() == os.geteuid(), 'LOCAL_ACCOUNT_MISMATCH')
    try:
        home = Path(pwd.getpwuid(os.getuid()).pw_dir)
    except (KeyError, OSError):
        raise Stop('LOCAL_ACCOUNT_UNAVAILABLE') from None
    require(home == EXPECTED_HOME, 'LOCAL_HOME_MISMATCH')
    directory(home, 'LOCAL_HOME_INVALID')
    return {'home': home, 'repository': EXPECTED_REPOSITORY, 'uid': os.getuid()}


def clean_environment(home, sidecar=None):
    # Construct from constants and the checked account home. Inherited environment
    # variables, tokens, Git overrides and application .env files are never read.
    result = {'HOME': str(home), 'PATH': '/usr/bin:/bin:/usr/sbin:/sbin',
              'LANG': 'C', 'LC_ALL': 'C', 'TERM': 'dumb', 'NO_COLOR': '1',
              'GIT_CONFIG_NOSYSTEM': '1', 'GIT_CONFIG_GLOBAL': '/dev/null',
              'GIT_TERMINAL_PROMPT': '0', 'GIT_OPTIONAL_LOCKS': '0',
              'GIT_NO_REPLACE_OBJECTS': '1'}
    if sidecar is not None:
        result['SUPABASE_GO_BINARY'] = str(sidecar)
    return result


def _git(journal, repository, env, phase, label, arguments, maximum=16384):
    require(phase in ('before', 'after'), 'LOCAL_CHECK_PHASE_INVALID')
    argv = [GIT, '--no-pager', '-c', 'core.fsmonitor=false', '-c', 'core.ignorestat=false',
            '-c', 'core.untrackedCache=false'] + arguments
    return process(journal, 'git_' + phase + '_' + label, argv, repository, env,
                   timeout=15, maximum=maximum)


def _exact_line(raw, expected, code):
    require(raw in (expected.encode('utf-8'), expected.encode('utf-8') + b'\n'), code)


def read_project_link(repository):
    raw = read_regular(repository / 'supabase' / '.temp' / 'project-ref', 128,
                       'SUPABASE_LINK_INVALID')
    _exact_line(raw, EXPECTED_PROJECT, 'SUPABASE_LINK_MISMATCH')
    return EXPECTED_PROJECT


def read_local_state(journal, repository, env, phase):
    require(repository == EXPECTED_REPOSITORY, 'LOCAL_REPOSITORY_MISMATCH')
    directory(repository, 'LOCAL_REPOSITORY_INVALID')
    directory(repository / '.git', 'LOCAL_GIT_DIRECTORY_INVALID')
    project = read_project_link(repository)
    _exact_line(_git(journal, repository, env, phase, 'root', ['rev-parse', '--show-toplevel']),
                str(repository), 'GIT_ROOT_MISMATCH')
    _exact_line(_git(journal, repository, env, phase, 'directory', ['rev-parse', '--absolute-git-dir']),
                str(repository / '.git'), 'GIT_DIRECTORY_MISMATCH')
    _exact_line(_git(journal, repository, env, phase, 'head', ['rev-parse', '--verify', 'HEAD']),
                EXPECTED_HEAD, 'GIT_HEAD_MISMATCH')
    _exact_line(_git(journal, repository, env, phase, 'tree', ['rev-parse', '--verify', 'HEAD^{tree}']),
                EXPECTED_TREE, 'GIT_TREE_MISMATCH')
    _exact_line(_git(journal, repository, env, phase, 'origin', ['config', '--get-all', 'remote.origin.url']),
                EXPECTED_ORIGIN, 'GIT_ORIGIN_MISMATCH')
    flags = _git(journal, repository, env, phase, 'index_flags', ['ls-files', '-v', '-z'], 1024 * 1024)
    require(flags.endswith(b'\0') and all(row.startswith(b'H ') and len(row) > 2
            for row in flags[:-1].split(b'\0')), 'GIT_INDEX_FLAGS_UNSUPPORTED')
    dirty = _git(journal, repository, env, phase, 'tracked_status',
                 ['status', '--porcelain=v1', '-z', '--untracked-files=no'], 65536)
    require(dirty == b'', 'GIT_TRACKED_WORKTREE_NOT_CLEAN')
    # Catch local linked-target changes during the sequential Git reads as well.
    require(read_project_link(repository) == project, 'SUPABASE_LINK_CHANGED')
    return {'head': EXPECTED_HEAD, 'tree': EXPECTED_TREE, 'origin': EXPECTED_ORIGIN,
            'tracked_worktree_clean': True, 'index_flags_supported': True,
            'project_ref': project}


def pinned_cli(home, sealed_pin):
    pin = parse_json(sealed_pin, 16384, 'CLI_PIN_INVALID')
    require(type(pin) is dict and pin.get('version') == '2.117.0'
            and pin.get('cache_relative') == PIN_CACHE and pin.get('entrypoint') == PIN_ENTRY
            and pin.get('sidecar') == PIN_SIDECAR and type(pin.get('files')) is dict
            and set(pin['files']) == PIN_FILES, 'CLI_PIN_INVALID')
    cache = home / PIN_CACHE
    directory(cache, 'CLI_CACHE_INVALID')
    verified = {}
    for name in sorted(PIN_FILES):
        descriptor = pin['files'][name]
        binary = name in (PIN_ENTRY, PIN_SIDECAR)
        keys = {'bytes', 'sha256', 'first_16_bytes_hex'} if binary else {'bytes', 'sha256'}
        require(type(descriptor) is dict and set(descriptor) == keys
                and type(descriptor.get('bytes')) is int and 0 < descriptor['bytes'] <= 100 * 1024 * 1024
                and type(descriptor.get('sha256')) is str
                and re.fullmatch('[0-9a-f]{64}', descriptor['sha256']), 'CLI_PIN_INVALID')
        if binary:
            require(descriptor.get('first_16_bytes_hex') == 'cffaedfe0c0000010000000002000000', 'CLI_PIN_INVALID')
        actual = fingerprint(cache / name, descriptor['bytes'], executable=binary, code='CLI_PIN_FILE_MISMATCH')
        require(all(actual[key] == descriptor[key] for key in descriptor), 'CLI_PIN_FILE_MISMATCH')
        verified[name] = dict(descriptor)
    return {'entrypoint': cache / PIN_ENTRY, 'sidecar': cache / PIN_SIDECAR,
            'version': pin['version'], 'files': verified}
