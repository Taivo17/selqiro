#!/usr/bin/env python3
"""Seal the opt-in multilingual advertising review helper on the accepted release runtime."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import types

BASE = '7d8ab0c6106770763e224f6d7c6b4494d3a184b9'
BRANCH = 'work/reklaami-ai-abi-20261221'
PREFIX = 'selqiro-reklaami-ai-abi-20261221'
FORMAT = 'selqiro-profile-news-release-v1'
DIRECTORY = 'scripts/releases/advertising_review_ai/'
DATABASE = 'supabase/releases/advertising-review-ai-v1/'
ACCEPTED_PACKAGER = 'scripts/releases/advertising_server/package.py'
ACCEPTED_DIRECTORY = 'scripts/releases/profile_news/'
MODULES = ('settings', 'journal', 'verification', 'database_protocol', 'database', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')
TEST_FILES = (
    'tests/advertising-review/protocol.test.cjs',
    'tests/advertising-review/server.test.cjs',
    'tests/advertising-review/client.test.cjs',
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/presentation.test.cjs',
    'tests/advertising-review-ai/protocol.test.cjs',
    'tests/advertising-review-ai/server.test.cjs',
    'tests/advertising-review-ai/provider.test.cjs',
    'tests/advertising-review-ai/images.test.cjs',
    'tests/advertising-review-ai/client.test.cjs',
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/v2/admin/advertising/page',
    '/api/v2/advertising-review/[action]/route',
    '/api/v2/advertising-review-ai/[action]/route',
)

# Only these exact progress strings differ. The accepted sealer checks literal
# cardinality and proves inverse substitution restores the complete source AST.
DISPLAY_TEXT = {
    'workflow': (
        ('Paigaldan aktiivse profiili Uudiste vaate…',
         'Paigaldan reklaami mitmekeelse ülevaatuse AI abilise…'),
        ('VALMIS: Uudiste kontrollid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.',
         'VALMIS: AI abilise testid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.'),
        ('Verceli Ready / Production ja Uudiste tegelik kasutus kinnitatakse selle commit’i järel.',
         'Verceli Ready / Production ning mitmekeelne reklaami ülevaatus kinnitatakse selle commit’i järel.'),
    ),
    'database': (
        ('Kontrollin Uudiste andmebaasiosa lähteolukorda…',
         'Kontrollin reklaami AI abilise andmebaasiosa lähteolukorda…'),
        ('Paigaldan Uudiste andmebaasiosa…',
         'Lisan privaatsed keelevalikud, tõlked ja AI tööde arvestuse…'),
        ('Kinnitan Uudiste andmebaasiosa eraldi ainult lugemise päringuga…',
         'Kinnitan reklaami AI abilise andmebaasiosa eraldi ainult lugemise päringuga…'),
    ),
    'verification': (
        ('Kontrollin Uudiste vaadet ja aktiivse profiili sisu…',
         'Kontrollin reklaami AI abi, tõlkeid, õigusi ja eelvaadet…'),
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
    accepted = types.ModuleType('selqiro_advertising_review_ai_package_core')
    accepted.__file__ = str(repo / ACCEPTED_PACKAGER)
    exec(compile(source, accepted.__file__, 'exec'), accepted.__dict__)
    for name in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT', 'DIRECTORY', 'DATABASE',
                 'TEST_FILES', 'ROUTES', 'DISPLAY_TEXT'):
        setattr(accepted, name, globals()[name])
    accepted.git = git
    proof = accepted.build(repo, commit, count, destination)
    proof.update(release_scope='advertising_review_multilingual_ai_helper',
                 database_mutation='add_private_review_language_reason_bundle_and_ai_jobs_budget',
                 existing_draft_media_functions='unchanged',
                 external_destination_safety='not_connected',
                 ai_provider_integration='explicit_opt_in',
                 ai_provider_live_validation='not_performed_no_credentials',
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
