"""Private destination lookup; exact source and bounded database release."""
BASE = '9ae50564df32eb14239a2e6f09f3aedf5c70ee01'
BRANCH = 'work/reklaami-sihtlingi-kontroll-20261221'
PREFIX = 'selqiro-reklaami-sihtlingi-kontroll-20261221'
FORMAT = 'selqiro-profile-news-release-v1'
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
