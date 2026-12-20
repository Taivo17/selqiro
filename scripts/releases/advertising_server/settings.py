"""Private server advertisement drafts; accepted bounded database release protocol."""
BASE = 'ca488b7b37bb7d4e1ad4b68bd37ddebd3853b0d8'
BRANCH = 'work/reklaam-serverisse-20261220'
PREFIX = 'selqiro-reklaam-serverisse-20261220'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = (
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/session.test.cjs',
    'tests/advertising-draft/owner-navigation.test.cjs',
    'tests/advertising-draft/store.test.cjs',
    'tests/advertising-draft/server-store.test.cjs',
    'tests/advertising-server/server.test.cjs',
    'tests/advertising-server/protocol.test.cjs',
    'tests/featured-pricing/catalog.test.cjs',
    'tests/featured-pricing/preview.test.cjs',
    'tests/ordinary-editable-draft.test.cjs',
    'tests/ordinary-editable-draft-ui.test.cjs',
    'tests/service-draft-photo-store.test.cjs',
    'tests/listing-create-identity-drafts.test.cjs',
)
ROUTES = (
    '/v2/news/page',
    '/v2/page',
    '/v2/products/page',
    '/v2/services/page',
    '/v2/jobs/page',
    '/v2/messages/page',
    '/v2/messages/[conversationId]/page',
    '/v2/my-area/page',
    '/v2/my-area/advertising/page',
    '/v2/profile/[slug]/page',
    '/api/v2/advertising-drafts/[action]/route',
)
