# Manual advertising decision reasons

This additive release upgrades the exact installed `advertising-review-v1`
catalog at source base `850fd29314faf02558bc3fcfb02a286f958e32b5`.
Approval may have a SQL `NULL` reason. Returning content for correction still
requires a trimmed 10–1000 UTF-16-unit explanation. Valid existing approval
notes remain accepted and every existing review and command row is preserved.

## Exact change

- Replace `advertising_review_private.reviews.reviews_check1` so only
  `needs_changes` requires a reason. Decided states still require an actor and
  timestamp; pending states must have no decision metadata.
- Replace only the body of
  `public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid)` to
  accept `NULL` for approval while applying all existing text validation when
  a note is provided.

The existing length and timestamp CHECKs, ACLs, RLS, administrator checks,
current-creative verification, command hashes, locks and request budgets stay
unchanged. JSON `null` is part of the command hash, so replaying a request with
an added or changed reason conflicts. No rows are backfilled. No Storage
object, bucket, policy, role, administrator membership or hosted resource is
created or changed. Approval remains private and cannot publish content,
start a paid period, spend Energy or assert that an external link is safe.

## Sealed installation

`preflight.sql` observes the complete retained catalog in a read-only
transaction. `apply.sql` takes the existing private draft and review release
locks, requires the exact before catalog, changes the two named definitions,
requires the exact after catalog, and commits once. A second apply refuses
the now-changed baseline. The installer then runs `verify.sql` separately,
with a fresh nonce and connection. An unexpected catalog is never accepted.
The retained `news_verified` receipt field denotes full catalog verification;
it does not grant news or advertising publication authority.

Use the sealed release installer. Do not copy individual SQL statements into
the hosted project or rerun the previous review installation. Historical
release files remain immutable.

## Reproduction

The fixture uses isolated native PostgreSQL 17.6 and synthetic accounts only.
Point `ADVERTISING_NATIVE_PG_RUNTIME` at a test-only `node_modules` containing
`@embedded-postgres/linux-x64@17.6.0-beta.15` and `pg@8.16.3`. The binary
package's included symlink hydration script must have run. These tools do not
become application dependencies.

```sh
node tests/advertising-review-decision/sql/capture.mjs
node --test tests/advertising-review-decision/sql/decision.test.mjs tests/advertising-review-decision/sql/release.test.mjs
```

Only a deliberate local native capture with `capture.mjs --write` regenerates
the new before/after catalogs and SQL envelopes. It validates all retained
source pins first and proves that only the one RPC definition and one CHECK
changed. It never writes historical release files.
