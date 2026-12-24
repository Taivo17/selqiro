"""Daily Lookup accounting and destination checks for advertising."""
BASE = '33703174114fd1538df1f6568942acddc037e697'
BRANCH = 'work/reklaami-paevapiir-20261224'
PREFIX = 'selqiro-reklaami-paevapiir-20261224'
FORMAT = 'selqiro-profile-news-release-v1'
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
