#!/usr/bin/env python3
"""Seal private advertisement destination lookups on the accepted release runtime."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import types

BASE = '9ae50564df32eb14239a2e6f09f3aedf5c70ee01'
BRANCH = 'work/reklaami-sihtlingi-kontroll-20261221'
PREFIX = 'selqiro-reklaami-sihtlingi-kontroll-20261221'
FORMAT = 'selqiro-profile-news-release-v1'
DIRECTORY = 'scripts/releases/advertising_link_safety/'
DATABASE = 'supabase/releases/advertising-link-safety-v1/'
ACCEPTED_PACKAGER = 'scripts/releases/advertising_server/package.py'
ACCEPTED_DIRECTORY = 'scripts/releases/profile_news/'
MODULES = ('settings', 'journal', 'verification', 'database_protocol', 'database', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')
TEST_FILES = (
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/presentation.test.cjs',
    'tests/advertising-draft/session.test.cjs',
    'tests/advertising-draft/owner-navigation.test.cjs',
    'tests/advertising-draft/store.test.cjs',
    'tests/advertising-draft/server-store.test.cjs',
    'tests/advertising-server/protocol.test.cjs',
    'tests/advertising-server/server.test.cjs',
    'tests/advertising-review/protocol.test.cjs',
    'tests/advertising-review/server.test.cjs',
    'tests/advertising-review/client.test.cjs',
    'tests/advertising-review-ai/protocol.test.cjs',
    'tests/advertising-review-ai/server.test.cjs',
    'tests/advertising-review-ai/provider.test.cjs',
    'tests/advertising-review-ai/images.test.cjs',
    'tests/advertising-review-ai/client.test.cjs',
    'tests/advertising-mobile-image/protocol.test.cjs',
    'tests/advertising-mobile-image/server.test.cjs',
    'tests/advertising-link-safety/protocol.test.cjs',
    'tests/advertising-link-safety/provider.test.cjs',
    'tests/advertising-link-safety/server.test.cjs',
    'tests/advertising-link-safety/client.test.cjs',
)

ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/v2/admin/advertising/page',
    '/api/v2/advertising-drafts/[action]/route',
    '/api/v2/advertising-review/[action]/route',
    '/api/v2/advertising-review-ai/[action]/route',
    '/api/v2/advertising-link-safety/[action]/route',
)

# Only these exact progress strings differ. The accepted sealer checks literal
# cardinality and proves inverse substitution restores the complete source AST.
DISPLAY_TEXT = {
    'workflow': (
        ('Paigaldan aktiivse profiili Uudiste vaate…',
         'Paigaldan reklaami sihtlingi teadaolevate ohtude kontrolli…'),
        ('VALMIS: Uudiste kontrollid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.',
         'VALMIS: sihtlingi kontrolli testid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.'),
        ('Verceli Ready / Production ja Uudiste tegelik kasutus kinnitatakse selle commit’i järel.',
         'Verceli Ready / Production ning sihtlingi kontrolli tegelik kasutus kinnitatakse selle commit’i järel.'),
    ),
    'database': (
        ('Kontrollin Uudiste andmebaasiosa lähteolukorda…',
         'Kontrollin sihtlingi kontrolli andmebaasiosa lähteolukorda…'),
        ('Paigaldan Uudiste andmebaasiosa…',
         'Lisan sihtlingi kontrolli privaatse arvestuse ja päringupiirangud…'),
        ('Kinnitan Uudiste andmebaasiosa eraldi ainult lugemise päringuga…',
         'Kinnitan sihtlingi kontrolli andmebaasiosa eraldi ainult lugemise päringuga…'),
    ),
    'verification': (
        ('Kontrollin Uudiste vaadet ja aktiivse profiili sisu…',
         'Kontrollin reklaami sihtlinki, tulemuste kehtivust, õigusi ja ülevaatust…'),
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
    accepted = types.ModuleType('selqiro_advertising_link_safety_package_core')
    accepted.__file__ = str(repo / ACCEPTED_PACKAGER)
    exec(compile(source, accepted.__file__, 'exec'), accepted.__dict__)
    for name in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT', 'DIRECTORY', 'DATABASE',
                 'TEST_FILES', 'ROUTES', 'DISPLAY_TEXT'):
        setattr(accepted, name, globals()[name])
    accepted.git = git
    proof = accepted.build(repo, commit, count, destination)
    proof.update(release_scope='private_advertising_destination_link_safety',
                 database_mutation='version_bound_lookup_jobs_cache_and_admission_limits',
                 external_destination_safety='known_threat_reputation_lookup',
                 provider='google_web_risk_lookup',
                 provider_live_validation='not_performed_synthetic_responses_only',
                 lookup_scope='submitted_url_only',
                 destination_content_fetch='none',
                 redirect_chain_validation='not_performed',
                 configuration_mutation='none_during_installation',
                 storage_object_mutation='none_during_installation',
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
