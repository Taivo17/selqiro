"""Compact discovery presentation scope; the accepted release runtime remains unchanged."""
BASE = '46d5142395e1a57f60e72d4c713120ff0c5bd747'
BRANCH = 'work/otsingu-ruum-20261218'
PREFIX = 'selqiro-otsingu-ruum-20261218'
FORMAT = 'selqiro-mobile-layout-release-v1'
TEST_FILES = ('tests/discovery-location-v1/frontend.test.cjs',
              'tests/discovery-location-v1/frontend-hooks.test.cjs',
              'tests/job-search-purpose.test.cjs',
              'tests/direct-discovery/entry.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')
