#!/usr/bin/env python3
"""Seal prepared-image advertising drafts on the accepted database release runtime."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import types

BASE = '4c5795e21837bef8625925d10e3c0a448a5dfe37'
BRANCH = 'work/reklaam-banner-20261220'
PREFIX = 'selqiro-reklaam-banner-20261220'
FORMAT = 'selqiro-profile-news-release-v1'
DIRECTORY = 'scripts/releases/advertising_banner/'
DATABASE = 'supabase/releases/advertising-banner-v1/'
ACCEPTED_PACKAGER = 'scripts/releases/advertising_server/package.py'
ACCEPTED_DIRECTORY = 'scripts/releases/profile_news/'
MODULES = ('settings', 'journal', 'verification', 'database_protocol', 'database', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')
TEST_FILES = (
    'tests/advertising-draft/presentation.test.cjs',
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/session.test.cjs',
    'tests/advertising-draft/owner-navigation.test.cjs',
    'tests/advertising-draft/store.test.cjs',
    'tests/advertising-draft/server-store.test.cjs',
    'tests/advertising-server/server.test.cjs',
    'tests/advertising-server/protocol.test.cjs',
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/api/v2/advertising-drafts/[action]/route',
    '/v2/products/page',
    '/v2/services/page',
    '/v2/jobs/page',
)

# Only these exact progress strings differ. The accepted sealer checks literal
# cardinality and proves inverse substitution restores the complete source AST.
DISPLAY_TEXT = {
    'workflow': (
        ('Paigaldan aktiivse profiili Uudiste vaate…',
         'Paigaldan valmis reklaampildi bänneri ja pildi paigutamise…'),
        ('VALMIS: Uudiste kontrollid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.',
         'VALMIS: reklaamibänneri kontrollid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.'),
        ('Verceli Ready / Production ja Uudiste tegelik kasutus kinnitatakse selle commit’i järel.',
         'Verceli Ready / Production ning reklaamibänneri salvestamine ja kuvamine kinnitatakse selle commit’i järel.'),
    ),
    'database': (
        ('Kontrollin Uudiste andmebaasiosa lähteolukorda…',
         'Kontrollin reklaamimustandi vormingu lähteolukorda…'),
        ('Paigaldan Uudiste andmebaasiosa…',
         'Lisan reklaamimustandi bänneri paigutuse salvestusvormingu…'),
        ('Kinnitan Uudiste andmebaasiosa eraldi ainult lugemise päringuga…',
         'Kinnitan reklaamimustandi vormingu eraldi ainult lugemise päringuga…'),
    ),
    'verification': (
        ('Kontrollin Uudiste vaadet ja aktiivse profiili sisu…',
         'Kontrollin reklaamibänneri paigutust, mustandi taastamist ja salvestuse õigusi…'),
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


def build(repo, candidate, count, destination):
    repo = Path(repo).resolve()
    commit = git(repo, 'rev-parse', '--verify', '--end-of-options', candidate + '^{commit}').decode().strip()
    if not re.fullmatch('[0-9a-f]{40}', commit):
        raise ValueError('PACKAGE_COMMIT_INVALID')
    source = git(repo, 'show', commit + ':' + ACCEPTED_PACKAGER)
    if source != git(repo, 'show', BASE + ':' + ACCEPTED_PACKAGER):
        raise ValueError('ACCEPTED_PACKAGER_CHANGED')

    # Execute only a committed sealer byte-equal to installed main. It retains
    # direct-parent, immutable runtime, SQL, manifest and one-write/readback gates.
    accepted = types.ModuleType('selqiro_advertising_banner_package_core')
    accepted.__file__ = str(repo / ACCEPTED_PACKAGER)
    exec(compile(source, accepted.__file__, 'exec'), accepted.__dict__)
    for name in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT', 'DIRECTORY', 'DATABASE',
                 'TEST_FILES', 'ROUTES', 'DISPLAY_TEXT'):
        setattr(accepted, name, globals()[name])
    accepted.git = git
    proof = accepted.build(repo, commit, count, destination)
    proof.update(release_scope='private_advertising_banner_drafts',
                 database_mutation='replace_valid_fields_function_only',
                 storage_object_mutation='none',
                 accepted_packager_sha256=hashlib.sha256(source).hexdigest(),
                 accepted_runtime_base=BASE)
    return proof


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True, type=Path)
    parser.add_argument('--candidate', default='HEAD')
    parser.add_argument('--test-count', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    print(json.dumps(build(args.repo, args.candidate, args.test_count, args.output), indent=2))
