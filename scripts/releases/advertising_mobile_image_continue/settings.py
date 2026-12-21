"""One exact continuation of the phone-image handoff check stop."""
BASE = '41705d3b40130d4fdb1295cdad939b21acf232c6'
BASE_TREE = 'f92032d1b9c943316198130bb2a96646ebc22f98'
REMOTE_BASE = '170733a13a095105e0bdb7d586971a7bfe875b70'
BRANCH = 'work/reklaami-telefonipildi-jatk-20261221'
PREFIX = 'selqiro-reklaami-telefonipildi-jatk-20261221'
FORMAT = 'selqiro-advertising-mobile-image-continuation-v1'
ORIGINAL_PREFIX = 'selqiro-reklaami-telefonipilt-20261221'
ORIGINAL_MANIFEST = '3ec2b2c22375c3786156d77d2d1a7cd1380ee834726627d9c2fcb758579c4c16'
ORIGINAL_REPORT = 'eafcf50952fe37070a8df49c24e1fefd4b6b5687084655bd095081f87c269987'
ORIGINAL_BYTES = 208603
ORIGINAL_COMMAND_COUNT = 110
ORIGINAL_TEST_INDEX = 82
ORIGINAL_HANDOFF_INDEX = 109
ORIGINAL_HANDOFF_STDOUT = '3b4d3aa90eefaef4b617da855d9ea0ef56b9a6a24d5d882d8002468698ee7b93'
TEST_COUNT = 220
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
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/v2/admin/advertising/page',
    '/api/v2/advertising-drafts/[action]/route',
    '/api/v2/advertising-review/[action]/route',
    '/api/v2/advertising-review-ai/[action]/route',
)

# A finite review boundary, followed by an exact old/new byte-and-mode inventory.
# No application, shared runtime, dependency, configuration or test-input exception.
ALLOWED_DELTA = frozenset((
    'scripts/releases/advertising_mobile_image_continue/settings.py',
    'scripts/releases/advertising_mobile_image_continue/bootstrap.py',
    'scripts/releases/advertising_mobile_image_continue/package.py',
    'scripts/releases/advertising_mobile_image_continue/prior.py',
    'scripts/releases/advertising_mobile_image_continue/source.py',
    'scripts/releases/advertising_mobile_image_continue/workflow.py',
    'scripts/releases/advertising_mobile_image_continue/README.txt',
    'tests/advertising-mobile-image-release/continuation.test.py',
    'tests/advertising-mobile-image-release/continuation_helpers.py',
    'docs/continuity/CURRENT_STATE.json',
    'docs/99_V2_HANDOFF_NEXT_CHAT.md',
    'docs/continuity/proofs/advertising-mobile-image-continuation-20261221/verification.json',
))
REQUIRED_CORRECTION = frozenset((
    'docs/continuity/CURRENT_STATE.json',
    'docs/99_V2_HANDOFF_NEXT_CHAT.md',
))
