"""Featured management scope, using the accepted one-write/readback release protocol."""
BASE = 'f60de21fc14d504c861c144edb7857a81dbe6174'
BRANCH = 'work/esiletostmine-minu-alas-20261218'
PREFIX = 'selqiro-esiletostmine-minu-alas-20261218'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = ('tests/featured-discovery-v1/frontend.test.cjs',
              'tests/featured-discovery/return.test.cjs',
              'tests/featured-discovery/read-scope.test.cjs',
              'tests/discovery-location-v1/frontend.test.cjs',
              'tests/discovery-location-v1/frontend-hooks.test.cjs',
              'tests/job-search-purpose.test.cjs',
              'tests/direct-discovery/entry.test.cjs',
              'tests/featured-management/server.test.cjs',
              'tests/featured-management-ui/frontend.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/listing/[id]/page', '/v2/horse-offer/[id]/page',
          '/v2/service/[id]/page', '/v2/job/[id]/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page',
          '/api/v2/featured-management/[action]/route')
