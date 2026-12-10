# First-publication discovery order — 10 December 2026

Prepared from accepted `main 87615f785f1766c541ef74e641913456343acf48`.
Production execution remains pending until the new Mac report confirms it.

## Behavior

Horse drafts retain their original `created_at`. First successful publication
already records `published_at` and starts the original 90-day lifetime. This
repair uses `coalesce(published_at, created_at)` for the horse discovery
projection's `sort_at`, including existing projection rows. Public eligibility
still excludes drafts and nonfinal content. Later edits, reactivation and
renewal retain the original publication rank.

The ordinary listing branch is unchanged: its final publication writer inserts
the public row and its immutable private publication receipt with the same
server timestamp. Legacy ordinary rows retain their known creation time.
Services and jobs retain their existing timestamp rules.

Existing marketplace pagination contexts become invalid because their sort
keys may have changed. Only the internal marketplace context epoch becomes 2;
public response/cursor schema remains 1. Service and job contexts are unchanged.
The result component exposes the existing “Show from the beginning” control
after a retained-page read error, so an open session has a deliberate recovery
path. It does not silently merge an old page with the new order.

## Exact mutation boundary

`changes.sql` contains two copied function declarations with two specific changes:

1. `discovery_private.refresh(text,text)`: horse sort source uses first publication.
2. `discovery_private.search(text,text,uuid,jsonb,integer,jsonb)`: marketplace-only
   internal cursor epoch changes.

`backfill.sql` updates only existing `horse_offer` projection rows whose
`sort_at` differs from the stored source timestamps. It does not insert missing
rows, geocode content, update location bindings, alter canonical rows, or rewrite
publication/expiry history. The historical discovery installation receipt is
preserved. Original release files remain immutable provenance.

## Guarded transaction

`build_release.py` generates `preflight.sql`, `apply.sql`, `verify.sql` and the
strict Python receipt adapter from the reviewed modules and pinned contract.

The read-only preflight accepts exactly the known old pair or installed new
pair and checks the corresponding projection values. A mixed pair, unknown
definition, missing/orphan projection, unexpected privilege/schema, or wrong
project stops the operation. The repair pins 14 retained discovery/helper/RPC
definitions, the nine-column projection shape, constraints, three indexes and
both horse discovery triggers. Fresh catalog authority includes owner, ACL,
function properties, roles, membership, source metadata, hosted settings and
the historical installation row. Only the two target definition hashes are
excluded from the unchanged-authority comparison.

The apply transaction takes a repair advisory lock, then `SHARE` locks on
`public.horse_offers` and `offer_location_private.horse_locations`, followed by
`SHARE ROW EXCLUSIVE` on `discovery_private.offers`, then `SHARE` on hosted
settings and historical installation. These match both horse refresh entrances.
Public SELECT searches remain possible. Other projection writers may wait
briefly; lock timeout is 2 seconds, statement timeout 15 seconds and transaction
timeout 25 seconds. Lock/deadlock errors roll back the transaction.

The apply rechecks metadata and rows under these locks and requires the exact
preflight authority/target fingerprints. Function replacements and backfill
commit together. Fresh postchecks require the new definitions, correct sort
values, unchanged authority, unchanged source timestamp metadata, and unchanged
non-sort horse projection data. Internal row hashes are never exported.

A one-off ceiling of 10,000 horse source rows and 10,000 horse projection rows
bounds this maintenance operation. Each count first reads at most 10,001 rows;
exceeding the ceiling stops the repair. This is not a runtime listing limit.
The new refresh/search functions retain the existing indexed runtime behavior.

The Mac runner binds the exact SQL bytes and current query nonce to a complete
HTTP response and strict one-row JSON receipt. The receipt contains aggregate
change count and metadata fingerprints; it exports no account rows, offer
identifiers, timestamps, points, texts or images. `apply_committed` remains
false in the apply acknowledgement: only an independent fresh verification
can confirm the committed state. An uncertain apply is never automatically
repeated; continuation can perform read-only reconciliation.

## Verification

- `tests/test_contract.py --report-stdout`: 9 strict receipt/source-template checks,
  one JSON summary and repository-relative input hashes, no hosted access.
- `tests/discovery-publication-order/functional.test.mjs`: 11 functional cases
  (12 Node tests including the parent) with exact retained discovery/lifecycle
  SQL and candidate mutation bodies on pinned PGlite 0.3.14 / PostgreSQL 17.5.
- `tests/discovery-publication-order/guarded.test.mjs`: whole generated template
  transactions and rejection paths in an explicitly synthetic authority fixture.
- `tests/discovery-publication-order/frontend-recovery.test.cjs`: 3 focused
  component/hook/pager cases; each fails against the old component.
- Fresh `npm run build`, including TypeScript and 68 application routes.

Proof files are under `tests/discovery-publication-order/proofs/`. Functional
fixture finality is synthetic; unchanged production publication writers, real
uploads, real accounts and hosted latency/concurrency are outside these tests.
The guarded fixture explicitly distinguishes its synthetic project/authority
rows from a real hosted database. A local fault-injected rollback test, when
included, is separate from unchanged-template successes.

## Execution

Use the sealed `selqiro-avaldamisaja-jarjestus-20261210` package and its current
`HOSTED_PORTAL.md` instruction. Do not copy bare SQL into a dashboard or rerun
the old discovery release. The package checks the accepted Mac base, new source,
focused tests, generated handoff and a fresh build before the guarded database
step; commit/push require independent SQL verification. The unique Downloads
JSON report and matching new Ready / Production evidence complete acceptance.
