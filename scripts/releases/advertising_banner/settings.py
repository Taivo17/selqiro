"""Prepared-image private ad drafts; exact source and bounded database release."""
BASE = '4c5795e21837bef8625925d10e3c0a448a5dfe37'
BRANCH = 'work/reklaam-banner-20261220'
PREFIX = 'selqiro-reklaam-banner-20261220'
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
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/api/v2/advertising-drafts/[action]/route',
    '/v2/products/page',
    '/v2/services/page',
    '/v2/jobs/page',
)
