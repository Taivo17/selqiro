# Featured discovery v1

This additive release provides authoritative featured search for marketplace,
services, and jobs. Installation creates an empty entitlement authority. It does
not feature any existing content, migrate `listing_boosts` or `is_featured`, charge
Energy, set prices, or expose a paid activation path.

## Modules and authority

| Source | Responsibility |
| --- | --- |
| `00_schema.sql` | Private, immutable entitlement body and audited revocation fields |
| `01_readers.sql` | Shared discovery context, live eligibility, seeded search, and natural-result status |
| `02_test_activation.sql` | Explicit administrative TEST grant/revoke operations with immutable idempotency receipts |
| `03_impressions.sql` | Short-lived viewer-bound signed tokens, bounded deduplication, and aggregate visibility counts |

The source type is restricted to `test`. Only the explicit administrative TEST
workflow can grant or revoke an entitlement. The workflow requires a service-role
request, a currently active administrative user, an available account, an explicit
operation UUID, explicit start/end times, and a reason. No browser role can read
or write the private tables or call the private helper functions.

An active entitlement is necessary but insufficient for display. Readers join it
to the current offer by kind, ID, publisher identity, and country, and call the
same `discovery_private.filters`, `eligible`, and `card` authority used by ordinary
discovery. Current publication state, source expiry, account availability,
provider visibility, blocking, category/purpose/view filters, and location
conditions therefore remain effective. Ordinary discovery functions and ordering
are unchanged. A selected center retains the existing same-country/verified-point
semantics; it is not an implicit radius limit.

## Public reader contract

`search_public_featured_discovery_v1(scope, country, center, filters, visit_seed,
result_limit, cursor)` accepts the existing normalized discovery filters. The
default result limit is 15; view-all pagination may request 1–30 items. A nonzero
UUID visit seed deterministically orders eligible `(kind, id)` values. Keeping the
seed preserves order within a visit, and a new seed rotates initial exposure.

Its exact envelope is:

```text
schema_version, scope, country_code, center_id, view, visit_seed,
result_limit, total_count, items, has_more, next_cursor, read_at
```

Each item contains `card`, `distance_m`, `location_precision`, `featured_until`,
and an opaque string `impression_token`. Cards reuse the ordinary public card
shape. Only the selected page is hydrated. The cursor is bound to the normalized
filters, country, center and center version, scope/view, viewer user and active
profile, seed, and page size. Pagination rechecks current eligibility; content
withdrawal or expiry can reduce the remaining pool.

`get_public_featured_discovery_status_v1(scope, country, center, filters,
offer_refs)` accepts up to 60 distinct canonical `{kind, id}` references from the
same scope. Its exact envelope is `schema_version`, `scope`, `country_code`,
`center_id`, `view`, `items`, and `read_at`. Each item contains `kind`, `id`, and
`featured_until`. This lets ordinary results display a badge independently of
whether the offer was selected for the initial rail.

`featured_until` is the entitlement deadline. Source publication or expiry may
remove eligibility earlier; every new read and recorded impression checks that
live authority. A browser should not interpret this deadline as a guarantee that
the underlying offer remains published until that time.

## Visibility measurements

Search and status reads never count as impressions. `record_featured_impression_v1`
accepts only a token signed by this release. The signature is bound to the current
viewer and active identity without putting those identifiers into the token
payload. Recording verifies the token lifetime, current context, current grant,
and live offer eligibility again.

Deduplication receipts contain keyed hashes and have a 48-hour retention window.
Daily aggregates contain entitlement/day/count values. The installation creates
one private random signing key, but no content grants, administrative operation
receipts, or impression rows. Administrative bounded purge is separate from the
public recording path. The browser visibility observer determines when to submit
a token; a network request or card render alone does not establish visibility.

## Guarded installation

Use the prepared guarded installer under `scripts/releases/featured_discovery/`.
The source modules are not independent installation commands. `apply.sql` is
generated from all four modules and executes only after an exact catalog baseline
check. Installation and its after-state verification occur in one transaction.
The release is additive and does not create provider infrastructure or modify
ordinary discovery authority.

`preflight.sql` and `verify.sql` run in read-only transactions and end with
`ROLLBACK`. All phases use bounded statement/lock timeouts and exactly one
`__RUN_NONCE__` replacement. The retained installer protocol is intentionally
`selqiro-profile-news-release-v1`; its legacy `news_verified` field means the
complete featured-discovery catalog was verified in this release. This is a
compatibility field name, not a claim about a new News change.

`dependency-contract.json` pins existing function definitions/owners from accepted
repository contracts plus the required schema columns and canonical pgcrypto 1.3
helpers. `before-catalog.json` and `after-catalog.json` pin the additive target,
including function/table/trigger/index/constraint metadata and effective role
permissions. Unknown metadata refuses installation instead of updating the
expected authority automatically. No provider secret or user row is part of the
metadata receipts.

Both standard HMAC overloads, `hmac(bytea,bytea,text)` and
`hmac(text,text,text)`, have explicit owner and definition pins. The builder checks
the real native pgcrypto catalog against those reviewed pins before constructing
release hashes; it never replaces those pins with newly observed definitions.
Every other same-name overload still refuses installation.

The first candidate omitted the standard text HMAC overload from the dependency
allowlist. The exact original expected and observed catalog hashes can be
reconstructed by changing only that overload entry. `baseline-correction-proof.json`
records this minimized evidence without report contents, user data or project
identifiers. The native regression reproduces both hashes with PostgreSQL's own
JSONB serialization, verifies canonical crypto before fixture adaptation, and
confirms that additional overloads, changed definitions and ownership still block
installation before any release object is created.

To rebuild the generated SQL and hashes after an intentional module change:

```sh
node tests/featured-discovery/build-release.mjs
FEATURED_WRITE_PROOF=1 node --test tests/featured-discovery/release-native.test.mjs
```

The builder and tests use an isolated native PostgreSQL runtime specified by
`FEATURED_NATIVE_PG_RUNTIME`. The runtime adapter also recognizes the retained
local test-runtime location. They never connect to a hosted database.
The recorded native proof used `@embedded-postgres/linux-x64` version
`17.6.0-beta.15` (PostgreSQL 17.6), `pg` version `8.16.3`, and the bundled `cube`
and `pgcrypto` extensions. These are isolated test dependencies, not application
dependencies or new production services.

## Verification scope

```sh
FEATURED_READER_NATIVE=1 node --test tests/featured-discovery/database.test.mjs
node --test tests/featured-discovery-v1/activation-impressions.native.test.mjs
node --test tests/featured-discovery/release-native.test.mjs
```

The reader suite runs the actual new schema/readers/impression module together
with the retained discovery SQL. It covers privacy, identity/country changes,
active intervals and revocation, every content scope, filter preservation, stable
pagination, bounded hydration, status references, and signed impression rechecks.
The activation suite covers administrative gates, idempotency, concurrent grants,
revocation, signature privacy, deduplication, and rollback. The guarded-release
suite covers baseline refusal, atomic rollback, additive installation, role drift,
privacy-authority drift, and all source hashes.

Retained account/horse/Auth fixtures are explicit witnesses, not production
authority proof. The production preflight intentionally reports those synthetic
dependencies as unknown. Only test-local hashes adapt them when exercising the
installer transaction; the production pins remain unchanged. The native proof
file records this boundary and states that no hosted writes occurred.

An optional PGlite reader run uses `SELQIRO_PGLITE_ROOT`; that mode substitutes an
explicit token witness and does not prove cryptography or actual impression
recording. The native run is the signed-token integration proof.
