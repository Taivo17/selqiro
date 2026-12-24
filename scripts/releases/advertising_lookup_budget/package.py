#!/usr/bin/env python3
"""Seal daily Lookup accounting and destination checks on the accepted runtime."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import types

BASE = '33703174114fd1538df1f6568942acddc037e697'
BRANCH = 'work/reklaami-paevapiir-20261224'
PREFIX = 'selqiro-reklaami-paevapiir-20261224'
FORMAT = 'selqiro-profile-news-release-v1'
DIRECTORY = 'scripts/releases/advertising_lookup_budget/'
DATABASE = 'supabase/releases/advertising-lookup-budget-v1/'
ACCEPTED_PACKAGER = 'scripts/releases/advertising_server/package.py'
ACCEPTED_DIRECTORY = 'scripts/releases/profile_news/'
MODULES = ('settings', 'journal', 'verification', 'database_protocol', 'database', 'workflow')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
DATABASE_FILES = ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json', 'cli-pin.json')
TEST_FILES = (
    'tests/advertising-destination/policy.test.cjs',
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-link-safety/client.test.cjs',
    'tests/advertising-link-safety/protocol.test.cjs',
    'tests/advertising-link-safety/provider.test.cjs',
    'tests/advertising-link-safety/server.test.cjs',
    'tests/advertising-review-ai/protocol.test.cjs',
    'tests/advertising-review-ai/server.test.cjs',
    'tests/advertising-review-hardening/client.test.cjs',
    'tests/advertising-review-hardening/server.test.cjs',
    'tests/advertising-review/client.test.cjs',
    'tests/advertising-review/protocol.test.cjs',
    'tests/advertising-review/server.test.cjs',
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
         'Paigaldan Web Riski päevase loenduri ja reklaamilinkide kontrollireeglid…'),
        ('VALMIS: Uudiste kontrollid, värske build, andmebaasi eraldi kinnitus ja täpse commit’i push on kinnitatud.',
         'VALMIS: reklaamilinkide testid, värske build, andmebaasi eraldi kontroll ja sama commit’i push on kinnitatud.'),
        ('Verceli Ready / Production ja Uudiste tegelik kasutus kinnitatakse selle commit’i järel.',
         'Kontrolli Vercelis sama commit’i olekut Ready / Production. Selqiros ava salvestatud reklaam ja värskenda tulemust.'),
    ),
    'database': (
        ('Kontrollin Uudiste andmebaasiosa lähteolukorda…',
         'Kontrollin Web Riski päevase loenduri lähteolukorda…'),
        ('Paigaldan Uudiste andmebaasiosa…',
         'Lisan Web Riski päevase loenduri ja arvestan tänase UTC päeva allesolevaid broneeringuid…'),
        ('Kinnitan Uudiste andmebaasiosa eraldi ainult lugemise päringuga…',
         'Kontrollin Web Riski loenduri paigaldust eraldi lugemispäringuga…'),
    ),
    'verification': (
        ('Kontrollin Uudiste vaadet ja aktiivse profiili sisu…',
         'Kontrollin reklaami sihtaadresse, ümbersuunamiste reegleid ja ülevaatust…'),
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
    accepted = types.ModuleType('selqiro_advertising_lookup_budget_package_core')
    accepted.__file__ = str(repo / ACCEPTED_PACKAGER)
    exec(compile(source, accepted.__file__, 'exec'), accepted.__dict__)
    for name in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT', 'DIRECTORY', 'DATABASE',
                 'TEST_FILES', 'ROUTES', 'DISPLAY_TEXT'):
        setattr(accepted, name, globals()[name])
    accepted.git = git
    proof = accepted.build(repo, commit, count, destination)
    proof.update(release_scope='private_advertising_lookup_budget',
                 database_mutation='independent_daily_global_lookup_reservations',
                 version_and_permission_guards='preserved',
                 automatic_resubmission='none',
                 provider_calls='none_during_installation',
                 configuration_mutation='none_during_installation',
                 storage_object_mutation='none_during_installation',
                 user_content_mutation='none_during_installation',
                 backend_termination='none_during_installation',
                 project_restart='none_during_installation',
                 landing_page_fetch='none',
                 automatic_redirect_following='none',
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
