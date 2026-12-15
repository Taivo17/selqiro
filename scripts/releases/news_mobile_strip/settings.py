"""Fixed follow-up scope; the issued mobile runtime remains unchanged."""
BASE = 'e5c45c870483dd6808df5437da87c56cdcce1d7c'
BRANCH = 'work/uudiste-kerimine-20261215'
PREFIX = 'selqiro-uudiste-kerimine-20261215'
FORMAT = 'selqiro-mobile-layout-release-v1'
TEST_FILES = ('tests/mobile-layout/header-scroll.test.cjs',
              'tests/news/client-return.test.cjs',
              'tests/news/client-ui.test.cjs',
              'tests/profile-announcements-v1/ui-text-disclosure.test.cjs')
ROUTES = ('/v2/news/page', '/v2/page', '/v2/products/page', '/v2/services/page', '/v2/jobs/page',
          '/v2/messages/page', '/v2/messages/[conversationId]/page',
          '/v2/my-area/page', '/v2/profile/[slug]/page')
