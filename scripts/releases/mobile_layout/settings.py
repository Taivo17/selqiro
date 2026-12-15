"""Fixed presentation release scope; mature runtime sources remain unchanged."""
BASE = 'cbf82d43a378e29ca8c94cd5f431bb838b2d01e6'
BRANCH = 'work/telefoni-vaade-20261215'
PREFIX = 'selqiro-telefoni-vaade-20261215'
FORMAT = 'selqiro-mobile-layout-release-v1'
TEST_FILES = ('tests/mobile-layout/header-scroll.test.cjs',
              'tests/news/client-return.test.cjs',
              'tests/news/client-ui.test.cjs',
              'tests/profile-announcements-v1/ui-text-disclosure.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')
