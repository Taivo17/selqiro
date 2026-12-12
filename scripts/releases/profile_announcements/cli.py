"""The accepted five-file CLI pin and linked project; never install or log in."""
import hashlib
import os
from pathlib import Path
import re
import stat
from selqiro_profile_announcements_support import require, regular, no_symlinks, strict_json

PROJECT = 'vyjletlmwoiwxsnsunlm'
CACHE = '.npm/_npx/aa8e5c70f9d8d161/node_modules'
ENTRY = '@supabase/cli-darwin-arm64/bin/supabase'
SIDECAR = '@supabase/cli-darwin-arm64/bin/supabase-go'
FILES = frozenset(('supabase/package.json', 'supabase/dist/supabase.js',
                  '@supabase/cli-darwin-arm64/package.json', ENTRY, SIDECAR))


def clean_environment(home, sidecar):
    return {'HOME': str(home), 'PATH': '/usr/bin:/bin:/usr/sbin:/sbin',
            'LANG': 'C', 'LC_ALL': 'C', 'TERM': 'dumb', 'NO_COLOR': '1',
            'GIT_CONFIG_NOSYSTEM': '1', 'GIT_CONFIG_GLOBAL': '/dev/null',
            'GIT_TERMINAL_PROMPT': '0', 'GIT_OPTIONAL_LOCKS': '0',
            'GIT_NO_REPLACE_OBJECTS': '1', 'SUPABASE_GO_BINARY': str(sidecar)}


def project_link(target):
    raw = regular(target / 'supabase/.temp/project-ref', 128)
    require(raw in (PROJECT.encode(), (PROJECT + '\n').encode()), 'SUPABASE_LINK_MISMATCH')


def fingerprint(path, descriptor, executable):
    maximum = descriptor['bytes']
    no_symlinks(path.absolute())
    before = path.lstat()
    require(stat.S_ISREG(before.st_mode) and before.st_size == maximum,
            'CLI_PIN_FILE_MISMATCH')
    require(not executable or os.access(path, os.X_OK), 'CLI_PIN_EXECUTABLE_REQUIRED')
    digest, first, size = hashlib.sha256(), b'', 0
    descriptor_fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(descriptor_fd, 'rb') as stream:
        opened = os.fstat(stream.fileno())
        require((opened.st_dev, opened.st_ino) == (before.st_dev, before.st_ino),
                'CLI_PIN_FILE_CHANGED')
        while True:
            block = stream.read(min(1024 * 1024, maximum - size + 1))
            if not block:
                break
            if not first:
                first = block[:16]
            size += len(block)
            require(size <= maximum, 'CLI_PIN_FILE_MISMATCH')
            digest.update(block)
        after = os.fstat(stream.fileno())
    require((opened.st_size, opened.st_mtime_ns, opened.st_ctime_ns)
            == (after.st_size, after.st_mtime_ns, after.st_ctime_ns)
            and size == maximum and digest.hexdigest() == descriptor['sha256'],
            'CLI_PIN_FILE_MISMATCH')
    if executable:
        require(first.hex() == descriptor['first_16_bytes_hex'], 'CLI_PIN_FILE_MISMATCH')


def pinned_cli(home, raw):
    require(type(raw) is bytes and len(raw) <= 16384, 'CLI_PIN_INVALID')
    pin = strict_json(raw)
    require(type(pin) is dict and pin.get('version') == '2.117.0'
            and pin.get('cache_relative') == CACHE and pin.get('entrypoint') == ENTRY
            and pin.get('sidecar') == SIDECAR and type(pin.get('files')) is dict
            and set(pin['files']) == FILES, 'CLI_PIN_INVALID')
    cache = home / CACHE
    no_symlinks(cache)
    require(cache.is_dir(), 'CLI_CACHE_INVALID')
    for name in sorted(FILES):
        row, binary = pin['files'][name], name in (ENTRY, SIDECAR)
        require(type(row) is dict and set(row) == ({'bytes', 'sha256', 'first_16_bytes_hex'}
                if binary else {'bytes', 'sha256'}) and type(row['bytes']) is int
                and 0 < row['bytes'] <= 100 * 1024 * 1024 and type(row['sha256']) is str
                and re.fullmatch('[0-9a-f]{64}', row['sha256']), 'CLI_PIN_INVALID')
        require(not binary or row['first_16_bytes_hex'] == 'cffaedfe0c0000010000000002000000',
                'CLI_PIN_INVALID')
        fingerprint(cache / name, row, binary)
    return {'entrypoint': cache / ENTRY, 'sidecar': cache / SIDECAR,
            'version': pin['version'], 'files': pin['files']}
