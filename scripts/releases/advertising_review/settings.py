"""Private advertisement review; exact source and bounded database release."""
BASE = 'deb7820e71bfc4ad396c8c454fd2848cb1753246'
BRANCH = 'work/reklaami-kontroll-20261220'
PREFIX = 'selqiro-reklaami-kontroll-20261220'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = (
    'tests/advertising-draft/presentation.test.cjs',
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/session.test.cjs',
    'tests/advertising-draft/owner-navigation.test.cjs',
    'tests/advertising-draft/store.test.cjs',
    'tests/advertising-draft/server-store.test.cjs',
    'tests/advertising-server/server.test.cjs',
    'tests/advertising-server/protocol.test.cjs',
    'tests/advertising-review/protocol.test.cjs',
    'tests/advertising-review/server.test.cjs',
    'tests/advertising-review/client.test.cjs',
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/api/v2/advertising-drafts/[action]/route',
    '/api/v2/advertising-review/[action]/route',
    '/v2/admin/advertising/page',
    '/v2/products/page',
    '/v2/services/page',
    '/v2/jobs/page',
)
