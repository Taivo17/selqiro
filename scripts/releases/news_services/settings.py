"""Services in News: fixed scope for the unchanged accepted database release runtime."""
BASE = 'c6655fe4ccf96cac27112f325fb371d27a79e22d'
BRANCH = 'work/uudiste-teenused-20261215'
PREFIX = 'selqiro-uudiste-teenused-20261215'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = ('tests/news/server.test.cjs',
              'tests/news/protocol-services.test.cjs',
              'tests/news/client-follow-events.test.cjs',
              'tests/news/client-transport.test.cjs',
              'tests/news/client-session.test.cjs',
              'tests/news/client-return.test.cjs',
              'tests/news/client-ui.test.cjs',
              'tests/news/client-hook.test.cjs',
              'tests/mobile-layout/header-scroll.test.cjs',
              'tests/profile-announcements-v1/ui-text-disclosure.test.cjs')
ROUTES = ('/v2/news/page', '/api/v2/news/route', '/v2/page', '/v2/products/page',
          '/v2/services/page', '/v2/service/[id]/page', '/v2/jobs/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')
