"""Multilingual review helper; exact source and bounded database release."""
BASE = '7d8ab0c6106770763e224f6d7c6b4494d3a184b9'
BRANCH = 'work/reklaami-ai-abi-20261221'
PREFIX = 'selqiro-reklaami-ai-abi-20261221'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = (
    'tests/advertising-review/protocol.test.cjs',
    'tests/advertising-review/server.test.cjs',
    'tests/advertising-review/client.test.cjs',
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/presentation.test.cjs',
    'tests/advertising-review-ai/protocol.test.cjs',
    'tests/advertising-review-ai/server.test.cjs',
    'tests/advertising-review-ai/provider.test.cjs',
    'tests/advertising-review-ai/images.test.cjs',
    'tests/advertising-review-ai/client.test.cjs',
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/v2/admin/advertising/page',
    '/api/v2/advertising-review/[action]/route',
    '/api/v2/advertising-review-ai/[action]/route',
)
