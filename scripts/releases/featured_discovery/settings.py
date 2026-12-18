"""Featured discovery scope, using the accepted one-write/readback release protocol."""
BASE = 'c426919748203893aabf7317069625748aba5f9f'
BRANCH = 'work/esiletostetud-rida-20261218'
PREFIX = 'selqiro-esiletostetud-20261218'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = ('tests/featured-discovery-v1/frontend.test.cjs',
              'tests/featured-discovery/return.test.cjs',
              'tests/featured-discovery/read-scope.test.cjs',
              'tests/discovery-location-v1/frontend.test.cjs',
              'tests/discovery-location-v1/frontend-hooks.test.cjs',
              'tests/job-search-purpose.test.cjs',
              'tests/direct-discovery/entry.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/listing/[id]/page', '/v2/horse-offer/[id]/page',
          '/v2/service/[id]/page', '/v2/job/[id]/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')
