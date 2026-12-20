#!/usr/bin/env python3
"""Seal the announcement phone layout with the accepted code-only guards."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import types

BASE = '6f6c090b248cb5a0ddbee6ed61b1324a24f2a75b'
BRANCH = 'work/teated-telefon-20261220'
PREFIX = 'selqiro-teated-telefon-20261220'
DIRECTORY = 'scripts/releases/announcement_mobile/'
ACCEPTED_DIRECTORY = 'scripts/releases/mobile_layout/'
MOBILE_RUNTIME = ('bootstrap', 'journal', 'verification', 'workflow')
TEST_FILES = (
    'tests/my-area-management/announcements.test.cjs',
    'tests/profile-announcements-v1/ui-text-disclosure.test.cjs',
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/announcements/new/page',
    '/v2/my-area/announcements/[announcementId]/page',
    '/v2/profile/[slug]/page',
)
DISPLAY_TEXT = {
    'verification.py': (
        ('Kontrollin telefoni päist, uudisteridu ja teate teksti avamist…',
         'Kontrollin Minu teadete haldust ja teate teksti avamist…'),
    ),
    'workflow.py': (
        ('Paigaldan telefoni kompaktse päise, keritavad uudisteread ja lühema teate eelvaate…',
         'Paigaldan Minu teadete telefonivaate paranduse…'),
        ('VALMIS: telefoni vaate kontrollid, värske build ja täpse commit’i push on kinnitatud.',
         'VALMIS: Minu teadete kontrollid, värske build ja täpse commit’i push on kinnitatud.'),
        ('Verceli Ready / Production ja telefoni vaadete tegelik kasutus kinnitatakse selle commit’i järel.',
         'Verceli Ready / Production ning Minu teadete vaade päris telefonis kinnitatakse selle commit’i järel.'),
    ),
}


def git(repo, *args):
    result = subprocess.run(['/usr/bin/git', '--no-pager', '--no-replace-objects',
        '--literal-pathspecs', '-C', str(repo), '-c', 'core.hooksPath=/dev/null',
        '-c', 'core.fsmonitor=false', *args], stdin=subprocess.DEVNULL,
        capture_output=True, timeout=30, check=False)
    if result.returncode != 0:
        raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
    return result.stdout


def display_text(filename, source):
    """Change only four exact quoted progress strings, never guard logic."""
    for before, after in DISPLAY_TEXT.get(filename, ()):
        old, new = ("'" + before + "'").encode(), ("'" + after + "'").encode()
        if source.count(old) != 1 or new in source:
            raise ValueError('PACKAGE_DISPLAY_TEXT_SOURCE_CHANGED')
        source = source.replace(old, new)
    return source


def build(repo, candidate, count, destination):
    repo = Path(repo).resolve()
    commit = git(repo, 'rev-parse', '--verify', '--end-of-options', candidate + '^{commit}').decode().strip()
    if not re.fullmatch('[0-9a-f]{40}', commit):
        raise ValueError('PACKAGE_COMMIT_INVALID')

    def unchanged(path):
        value = git(repo, 'show', commit + ':' + path)
        if value != git(repo, 'show', BASE + ':' + path):
            raise ValueError('ACCEPTED_MOBILE_SOURCE_CHANGED')
        return value

    # Read the accepted sealer and runtime from the committed candidate and
    # compare their bytes with installed main before executing the sealer.
    # Parent, manifest, input, process, build and report guards stay unchanged.
    packager_path = ACCEPTED_DIRECTORY + 'package.py'
    source = unchanged(packager_path)
    accepted = types.ModuleType('selqiro_announcement_mobile_package_core')
    accepted.__file__ = str(repo / packager_path)
    exec(compile(source, accepted.__file__, 'exec'), accepted.__dict__)
    for name in ('BASE', 'BRANCH', 'PREFIX', 'DIRECTORY', 'TEST_FILES', 'ROUTES'):
        setattr(accepted, name, globals()[name])
    mobile_sources = {name + '.py': unchanged(ACCEPTED_DIRECTORY + name + '.py')
                      for name in MOBILE_RUNTIME}
    payloads = {name: display_text(name, raw) for name, raw in mobile_sources.items()}

    def source_read(target, *args):
        if len(args) == 2 and args[0] == 'show':
            prefix = commit + ':' + DIRECTORY
            if args[1].startswith(prefix):
                filename = args[1][len(prefix):]
                if filename in payloads:
                    return payloads[filename]
        return git(target, *args)

    accepted.git = source_read
    proof = accepted.build(repo, commit, count, destination)
    unchanged_count = proof['unchanged_runtime_sources'] + len(MOBILE_RUNTIME) - len(DISPLAY_TEXT)
    proof.update(release_scope='my_area_announcement_mobile_layout',
                 database_mutation='none', storage_object_mutation='none',
                 unchanged_runtime_sources=unchanged_count,
                 accepted_mobile_base=BASE,
                 accepted_packager_sha256=hashlib.sha256(source).hexdigest(),
                 accepted_mobile_runtime_sha256={name: hashlib.sha256(raw).hexdigest()
                                                for name, raw in sorted(mobile_sources.items())},
                 display_only_runtime_sha256={name: hashlib.sha256(payloads[name]).hexdigest()
                                              for name in sorted(DISPLAY_TEXT)},
                 display_only_replacements=sum(len(values) for values in DISPLAY_TEXT.values()))
    return proof


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--test-count', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.test_count, args.output), indent=2))
