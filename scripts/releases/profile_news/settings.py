"""Fixed release scope; mature runtime modules are sealed without source edits."""
BASE = '6f10bd2e1a4e6058451f693d84cb0c373069a8fb'
BRANCH = 'work/uudised-20261215'
PREFIX = 'selqiro-uudised-20261215'
FORMAT = 'selqiro-profile-news-release-v1'
TEST_FILES = ('tests/news/server.test.cjs',
              'tests/news/client-follow-events.test.cjs',
              'tests/news/client-transport.test.cjs',
              'tests/news/client-session.test.cjs',
              'tests/news/client-return.test.cjs',
              'tests/news/client-ui.test.cjs',
              'tests/news/client-hook.test.cjs')
ROUTES = ('/v2/news/page', '/api/v2/news/route')
