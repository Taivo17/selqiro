"""One exact continuation of the confirmed, read-only featured preflight stop."""
BASE = '51cb64fbb0b7c6b24e6764f5921bfba95e59bc0c'
BASE_TREE = 'eaa370c8e609eecbe6a909f827f37f4cfe49c0e9'
REMOTE_BASE = 'c426919748203893aabf7317069625748aba5f9f'
BRANCH = 'work/esiletostetud-lahteolukord-20261218'
PREFIX = 'selqiro-esiletostetud-jatk-20261218'
FORMAT = 'selqiro-featured-discovery-recovery-v1'
ORIGINAL_PREFIX = 'selqiro-esiletostetud-20261218'
ORIGINAL_MANIFEST = '4b1a958ba03615f6b5b125fad5b30c6c7d9032fb599ac740bd780d6a6caf0972'
ORIGINAL_REPORT = 'd8a2d9c0fb5bb9cdd0f01c9c821701646cce609587fceb843e612c65f4822f77'
ORIGINAL_BYTES = 382219
TEST_COUNT = 84
TEST_FILES = ('tests/featured-discovery-v1/frontend.test.cjs',
              'tests/featured-discovery/return.test.cjs',
              'tests/featured-discovery/read-scope.test.cjs',
              'tests/discovery-location-v1/frontend.test.cjs',
              'tests/discovery-location-v1/frontend-hooks.test.cjs',
              'tests/job-search-purpose.test.cjs',
              'tests/direct-discovery/entry.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/listing/[id]/page', '/v2/horse-offer/[id]/page',
          '/v2/service/[id]/page', '/v2/job/[id]/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')

# A finite review boundary, followed by an exact old/new byte-and-mode inventory.
# No application, shared runtime, dependency, configuration or test-input exception.
ALLOWED_DELTA = frozenset((
    'scripts/releases/featured_discovery_recovery/settings.py',
    'scripts/releases/featured_discovery_recovery/bootstrap.py',
    'scripts/releases/featured_discovery_recovery/package.py',
    'scripts/releases/featured_discovery_recovery/prior.py',
    'scripts/releases/featured_discovery_recovery/source.py',
    'scripts/releases/featured_discovery_recovery/workflow.py',
    'scripts/releases/featured_discovery_recovery/README.txt',
    'tests/featured-discovery-release/recovery.test.py',
    'tests/featured-discovery-release/recovery_helpers.py',
    'supabase/releases/featured-discovery-v1/README.md',
    'supabase/releases/featured-discovery-v1/dependency-query.sql',
    'supabase/releases/featured-discovery-v1/catalog-query.sql',
    'supabase/releases/featured-discovery-v1/dependency-contract.json',
    'supabase/releases/featured-discovery-v1/before-catalog.json',
    'supabase/releases/featured-discovery-v1/after-catalog.json',
    'supabase/releases/featured-discovery-v1/preflight.sql',
    'supabase/releases/featured-discovery-v1/apply.sql',
    'supabase/releases/featured-discovery-v1/verify.sql',
    'supabase/releases/featured-discovery-v1/expected-contract.json',
    'supabase/releases/featured-discovery-v1/release-native-proof.json',
    'supabase/releases/featured-discovery-v1/baseline-correction-proof.json',
    'tests/featured-discovery/build-release.mjs',
    'tests/featured-discovery/release-native.test.mjs',
    'docs/continuity/CURRENT_STATE.json',
    'docs/99_V2_HANDOFF_NEXT_CHAT.md',
    'docs/continuity/HOSTED_PORTAL.md',
    'docs/featured-discovery.md',
    'proofs/featured-discovery-recovery-20261218/stopped-installation.json',
    'proofs/featured-discovery-recovery-20261218/verification.json',
))
