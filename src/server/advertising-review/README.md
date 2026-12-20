# Saved advertisement content review

Six same-origin POST actions under `/api/v2/advertising-review/[action]`
use verified bearer authentication followed by service-only, permission-checked
database operations. Owner submissions read the persisted draft, validate
completeness with the shared destination syntax normalizer, and submit its exact
revision. The database atomically rechecks the revision and binds the content,
image, presentation and targeting. No client-supplied creative is submitted.

Admin list/detail/decision/photo RPCs require an existing active `admin_users`
entry and an available account/active selected identity. They also check the
advertiser's current ownership and account. A manual decision is optimistic and
request-ID bound. A changed draft is stale. No review operation publishes an ad.

The private image response checks the exact review version before and after the
Storage read, verifies size and digest, and never accepts a caller-selected path.
The browser receives authenticated WebP bytes with private/no-store headers.
There is no destination fetch, redirect following, Web Risk or AI call. All review
projections explicitly report `linkCheck: not_configured` and `publishable: false`.

The additive SQL release is `supabase/releases/advertising-review-v1/`.
Historical draft/schema/Storage releases are unchanged. Existing media cleanup
does not retain old creative solely for a stale review. Review metadata and
command receipts provide the minimal audit; operational retention/appeal rules
remain required before commercial launch.

Behavioural tests: `tests/advertising-review/`; real disposable PostgreSQL tests:
`tests/advertising-review/sql/`; bounded release tests:
`tests/advertising-review-release/`. Local tests are not production acceptance.
