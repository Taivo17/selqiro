"""Private advertisement draft scope on the accepted code-only release runtime."""
BASE = 'a88ae1cee063ecf74620248824420716c14cb7fa'
BRANCH = 'work/reklaami-mustand-20261220'
PREFIX = 'selqiro-reklaami-mustand-20261220'
FORMAT = 'selqiro-mobile-layout-release-v1'
TEST_FILES = (
    'tests/advertising-draft/creative.test.cjs',
    'tests/advertising-draft/session.test.cjs',
    'tests/advertising-draft/owner-navigation.test.cjs',
    'tests/advertising-draft/store.test.cjs',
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
)
