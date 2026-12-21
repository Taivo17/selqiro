"""Review buttons and decision reason policy; exact source and bounded database release."""
BASE = '850fd29314faf02558bc3fcfb02a286f958e32b5'
BRANCH = 'work/reklaami-kontrolli-nupud-20261221'
PREFIX = 'selqiro-reklaami-kontrolli-nupud-20261221'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = (
    'tests/advertising-review/protocol.test.cjs',
    'tests/advertising-review/server.test.cjs',
    'tests/advertising-review/client.test.cjs',
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/presentation.test.cjs',
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/v2/admin/advertising/page',
    '/api/v2/advertising-review/[action]/route',
)
