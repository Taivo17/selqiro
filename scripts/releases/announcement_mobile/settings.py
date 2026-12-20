"""My Area announcement layout on the accepted code-only release runtime."""
BASE = '6f6c090b248cb5a0ddbee6ed61b1324a24f2a75b'
BRANCH = 'work/teated-telefon-20261220'
PREFIX = 'selqiro-teated-telefon-20261220'
FORMAT = 'selqiro-mobile-layout-release-v1'
TEST_FILES = (
    'tests/my-area-management/announcements.test.cjs',
    'tests/profile-announcements-v1/ui-text-disclosure.test.cjs',
)
ROUTES = (
    '/v2/my-area/page',
    '/v2/my-area/announcements/new/page',
    '/v2/my-area/announcements/[announcementId]/page',
    '/v2/profile/[slug]/page',
)
