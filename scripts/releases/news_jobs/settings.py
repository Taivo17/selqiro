"""News v3 jobs and publisher logos: fixed scope for the accepted release runtime."""
BASE = '6fa50f80dd0f6ecb6221c08d3cc081eca3c189fc'
BRANCH = 'work/uudiste-logod-too-20261216'
PREFIX = 'selqiro-uudiste-logod-too-20261216'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = ('tests/news/server.test.cjs',
              'tests/news/protocol-services.test.cjs',
              'tests/news/protocol-jobs.test.cjs',
              'tests/news/client-follow-events.test.cjs',
              'tests/news/client-transport.test.cjs',
              'tests/news/client-session.test.cjs',
              'tests/news/client-return.test.cjs',
              'tests/news/client-ui.test.cjs',
              'tests/news/client-hook.test.cjs',
              'tests/mobile-layout/header-scroll.test.cjs',
              'tests/profile-announcements-v1/ui-text-disclosure.test.cjs')
ROUTES = ('/v2/news/page', '/api/v2/news/route', '/v2/page', '/v2/products/page',
          '/v2/services/page', '/v2/service/[id]/page', '/v2/jobs/page', '/v2/job/[id]/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')
