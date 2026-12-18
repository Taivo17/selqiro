"""Featured-offer presentation scope on the accepted code-only release runtime."""
BASE = '5f940563d2bb66b98994ce0d608fcb1152060c31'
BRANCH = 'work/esiletostetud-kujundus-20261218'
PREFIX = 'selqiro-esiletostetud-kujundus-20261218'
FORMAT = 'selqiro-mobile-layout-release-v1'
TEST_FILES = ('tests/featured-discovery-v1/frontend.test.cjs',
              'tests/featured-discovery/return.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')
