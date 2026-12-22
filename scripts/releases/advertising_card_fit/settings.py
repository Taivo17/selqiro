"""Card image fitting on the accepted code-only release runtime."""
BASE = '11fb9cf2f111ce78686b24db0be237225168b98c'
BRANCH = 'work/reklaami-pildi-sobitamine-20261222'
PREFIX = 'selqiro-reklaami-pildi-sobitamine-20261222'
FORMAT = 'selqiro-mobile-layout-release-v1'
TEST_FILES = (
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/presentation.test.cjs',
    'tests/advertising-draft/session.test.cjs',
    'tests/advertising-draft/server-store.test.cjs',
    'tests/advertising-mobile-image/protocol.test.cjs',
    'tests/advertising-review/protocol.test.cjs',
    'tests/advertising-review/client.test.cjs',
    'tests/advertising-card-fit/fit.test.cjs',
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/v2/admin/advertising/page',
)
