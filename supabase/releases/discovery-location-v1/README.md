# Country discovery v1

This reviewed release adds country-scoped discovery for ordinary listings, horse
listings, services and jobs. It does not replace public detail/profile readers,
change account/block/publication visibility, implement promoted offers/payments,
change the home page, or silently geocode existing offers.

## Public contract

The three new functions are `search_public_marketplace_location_v1`,
`search_public_services_location_v1` and `search_public_jobs_location_v1`. Each
accepts `p_country_code text`, `p_center_id uuid`, `p_filters jsonb`,
`p_result_limit integer` (1–30) and `p_cursor jsonb`. The exact response is:

```
{schema_version:1,scope,country_code,center_id,sort,view,items,
 result_limit,has_more,next_cursor,read_at}
```

Each item wraps an unchanged existing public card in
`{card,distance_m,location_precision}`. No distance is returned in country/newest
mode. A center requires a saved, explicitly chosen, provider-verified locality or
region point in the selected country. Nearest mode requires a current offer
location binding; country mode can include known-country offers without points.
Unknown countries are excluded. Existing canonical English/Estonian country
names and ISO codes are matched exactly, without city/profile inference.

Marketplace filters are `query`, `category`, `subcategory`, `detail_category`,
`condition`, `transaction_kind`; service filters are `query`, `category`,
`subcategory`; job filters are `query`, `category`, `workplace_type`,
`employment_type`, `working_time`, `view`. Jobs explicitly separate local
(on-site/hybrid) and remote views. Remote results retain the selected country,
use newest ordering and require a null effective center. Remote work does not
receive a geographic distance.

The cursor is a bounded opaque six-field JSON object tied to the canonical
country, selected center and immutable center value, filters, actor, scope, view,
ordering and result limit. It preserves the exact unrounded chord float and a
stable timestamp/kind/ID tie order. The cursor is a pagination context check,
not an authorization token; all current visibility rules are evaluated again on
every request. Concurrent edits can move results between pages, as with ordinary
live keyset pagination. No whole-country total count or client-side full-country
load is used.

## Spatial index and privacy

`discovery_private.offers` is a private read index containing identity, country,
current binding ID, ordering timestamp and optional coarse point. Source content,
prices, media and eligibility remain authoritative in their existing tables and
read helpers. Source/current-link triggers update the index in the same
transaction. Historical location commands, profile points and private exact
horse coordinates are never used as distance fallbacks. Legacy horse cards
retain their existing Estonia market semantics; explicitly selected horse
localities are added through the separately reviewed canonical publication
wrapper in `02_horse_location.sql`.

The PostgreSQL `cube` 1.5 extension indexes a four-dimensional point: one exact
country/scope coordinate followed by a three-dimensional unit-sphere point. The
country/scope box is an index condition and country equality remains an explicit
predicate. Within that box, chord distance is monotonic in spherical distance,
including the antimeridian and poles. Returned metres are rounded approximate
straight-line great-circle distances using radius 6,371,008.8 metres. They are
not road distances or ellipsoidal survey measurements.

The nearest function locally disables bitmap scans because the examined PG17
planner otherwise selected a country bitmap scan/top-N sort for the cube box.
The setting is confined to this function. The real selection SQL was exercised
with `EXPLAIN ANALYZE` on 5,001 synthetic rows: it used the GiST ordered index and
an incremental tie sort, returning 31 rows after visiting 32 index rows. This
proves an indexed access path and bounded page hydration on that fixture. It is
not a million-row hosted performance result. Sparse filters, large equal-distance
groups and later pages can require scanning additional candidates.

PostgreSQL's ordinary trusted-extension path gives the extension to the caller
and its C members to the bootstrap superuser. Supabase can instead delegate the
extension creation to its configured provider superuser. The installer reads
registered `pg_settings` metadata before DDL and determines one expected owner:
`postgres` for the ordinary path, or bootstrap OID 10 for the recognized
Supautils path. It checks the extension allow-list, current privileged-role
membership, current/deprecated superuser aliases and their exact role/OID.
Unregistered placeholders, ambiguous settings, wildcards, cube schema overrides
or an unsupported delegated owner stop before mutation.

The provider version restriction is also recognized without changing it. In
`off`, the explicit `VERSION '1.5'` is retained. In `warn`, Supautils removes that
option before privilege elevation and uses the extension control-file default.
The installer accepts this path only when the observed
`pg_available_extensions.default_version` is exactly `1.5`; an absent, null or
different default stops in read-only preflight. `error` and unknown restriction
modes remain unsupported. The observed default is included in the internal
configuration fingerprint on preflight, apply and independent readback. The
module keeps its explicit version request, and the final exact version, owner,
member, schema and access checks remain mandatory.

The settings, caller and ownership prediction are fingerprinted into the release
authority and final target. The exact `cube_installation` receipt object reports
`mode`, `extension_owner`, `extension_owner_oid`, `member_owner_oid` and
`configuration_fingerprint`; preflight, apply and independent readback must agree.
Provider custom-script paths are hashed with the configuration. Their presence
is not taken as evidence that their effects are safe: every original function,
schema, member, owner and access check still runs after extension creation.

The installer does not change roles or provider settings. It retains all 40
native cube function definitions and bootstrap member ownership, and denies
nonowner browser/service access to the private extension schema. Public APIs
expose JSON, never the cube type or operators. Primary references:

- https://www.postgresql.org/docs/17/cube.html
- https://www.postgresql.org/docs/17/sql-createextension.html
- https://www.postgresql.org/docs/17/view-pg-available-extensions.html
- https://www.postgresql.org/docs/17/indexes-ordering.html
- https://github.com/supabase/supautils/tree/f5f96758c728d88a61d8eb6f860f966745ee49b9
- https://supabase.com/kb/troubleshooting/cant-change-the-default-privileges-of-supabase_admin-in-the-public-schema-448af9

## Public center selection

The public server routes call service-only reserve/complete/select functions;
browser roles cannot select arbitrary coordinates or write/enumerate the private
center/cache tables. The server verifies a short-lived discovery-specific signed
selection proof. A chosen UUID resolves to immutable normalized location data;
the digest includes all ten fields, including translated labels. Public search
requires that saved UUID and matching country.

The lookup cache keeps at most 1,024 query entries and eight results per entry;
positive entries last 24 hours, empty entries five minutes and leases 30 seconds.
Admission is globally bounded at 120 requests/minute, public provider misses at
1,000/day, and misses also use the existing shared profile-location provider
budget of 3,000/day with 250 ms spacing. A provider miss is reserved before the
external request. Completion verifies the still-current lease and country.
Selection shares admission and stops at 100,000 stored centers. These deliberate
launch limits can temporarily return a bounded unavailable/rate-limited state;
they do not grant an unbounded anonymous provider quota.

## Atomic release and exact evidence

Run only through the sealed updater that supplies nonces and fresh fingerprints.
`00`–`05` are reviewed source components, not standalone production migration
instructions. `preflight.sql`, `apply.sql`, `verify.sql` are generated by
`build_release.py`; the builder checks module/manifest sources and binds the
strict Python receipt parser template and `cube-installation-context.sql`. Generated SQL remains below 262,144 bytes
and accepted HTTP results below 8,192 bytes.

The preflight requires current user/database `postgres`, PostgreSQL 17 and the
byte-identical accepted whole-catalogue fingerprint from the successful
04bf9e0 privilege release. It requires cube to be absent and trusted/relocatable
version 1.5 available. An unexpected existing extension/schema, provider change,
role/grant drift or other metadata change stops the release. The raw before
catalogue hash is unchanged from the predecessor; the new authority hash also
binds the observed extension configuration. No guessed reader
role, elevated membership or provider-admin default privilege change is used.

Initial index construction has a hard total cap of 10,000 source offers across
all four tables. The cap is checked with bounded source reads and repeated under
source/current-link locks before any mutation. This is a conservative test-launch
bootstrap guard, not a search-capacity limit. Above the cap the release stops and
requires a separately reviewed bounded migration; it never silently seeds only
part of the portal.

Apply takes transaction-local 2-second lock, 25-second statement and 30-second
transaction limits. Sources/current links are locked while the index and triggers
are installed. After source execution, guards check 68 compiled function
definitions/owners, ten exact trigger definitions, nine new private tables,
private schema/table/function access, and the horse kind constraint. The whole
old catalogue must remain identical after normalizing only those exact reviewed
additions, the three existing horse helper bodies and the one kind constraint.
All existing DML/column ACLs, RLS/policies, owners, role membership, provider-managed
default privileges and unrelated functions remain in the comparison.

An owner-only installation record stores the verified authority and final
catalogue fingerprint atomically. The final target includes cube type/operator/
operator-class/family/access-method/member metadata as well as the whole
catalogue and the predicted cube-installation context. A separate `BEGIN READ ONLY` query independently recomputes these
values and checks the new surface before reporting the committed result. The
updater permanently records one apply intent before dispatch; uncertain outcomes
permit independent readback, not a second write. Initial already-after state is
not permission for a fresh continuation to apply again.

Preflight/apply may count source offers and build the private index. Receipts
explicitly distinguish those offer reads from account-row reads; no account or
offer content is exported. Generic Management API transport sends `{query}`;
SQL itself enforces read-only preflight/verification. The obsolete HTTP
`read_only` transport switch is intentionally absent.

## Verification and limits

- `native.test.mjs`: 15 substantive search/visibility/binding/quota/planner cases
  (16 Node tests including the parent) on PGlite 0.3.14 / PostgreSQL 17.5, cube 1.5.
- `release-native.test.mjs`: 16 atomic release cases (17 including the parent),
  including exact-before refusal, the 10,001-row cap, stale grants, rollback of
  injected failure, one apply, independent readback and authority/access drift.
  Only PGlite's exact database-name literal (`template1`) and the synthetic
  catalogue baseline are substituted locally; production files keep exact
  `postgres` context and the accepted production catalogue hash.
- `release-provider-native.test.mjs`: 17 isolated provider-owner/version cases
  (18 including the parent), with a distinct real non-superuser `postgres` and
  bootstrap owner. The engine has no Supautils binary: its registered-setting
  rows, the rewrite of the VERSION option before elevation, and the role
  transition around `CREATE EXTENSION` are explicit synthetic substitutions.
  Its control-default fixture initially comes from the real read-only PostgreSQL
  view; negative/drift cases change only that fixture copy. Ordinary trusted and
  modeled delegated/warn creation use real cube 1.5 in PostgreSQL. The fixture
  verifies null/missing/mismatched defaults, unsupported restriction modes,
  exact owner prediction, configuration/default drift, isolated transaction
  rollback and independent owner readback. These
  cases do not assert full catalogue acceptance: PGlite cannot grant pg_database
  SELECT to the new non-superuser (XX000 tuple concurrently deleted). The 16
  full atomic cases remain the separate catalogue/ACL proof. This isolated proof
  is not evidence of the hosted provider's current configuration or binary.
- `receipt_contract_test.py`: 29 dependency-free receipt-contract cases, including
  the exact ownership/configuration object and drift between stages.
- `release.test.cjs`: six local wrapper/proof/reproduction checks; the user's Mac
  verifies sealed native evidence without installing a PostgreSQL test runtime.
- The full retained horse publication chain and public-center/frontend tests are
  separate reviewed proofs owned by their implementation paths.

The proof files bind the checked source and are local test evidence. Hosted
extension availability, live catalogue acceptance, deployment status, actual
search behavior and provider coverage are confirmed only after the user runs the
sealed update and its independent database/deployment checks. Existing offers
without current verified points require explicit location selection before they
can appear in nearest mode; the release performs no bulk geocoding or inferred
location backfill.

## Continuation after an unconfirmed installation

The predecessor reported an inventory guard failure and its subsequent verify
could not find the installation record. That verify result alone cannot tell a
partial installation from a fully rolled-back transaction. A fresh continuation
must first obtain the exact predecessor-compatible BEFORE catalogue fingerprint,
with both new schemas and cube absent. This is the independent rollback witness.
It must also recognize and fingerprint the current extension configuration.
Only then may its own separately persisted intent authorize one corrected apply.
The consumed predecessor intent is preserved and is never reset or replayed.
The generic predecessor error did not expose the particular mismatched object;
provider ownership is a documented compatibility defect corrected here, not a
claimed observation of the previous live extension owner.

## Continuation after the observed WARN refusal

The accepted read-only configuration report from 9 December 2026 confirmed the
exact prior catalogue and absence of cube and both discovery schemas. It also
reported registered enum/superuser `supautils.restrict_extension_versions=warn`
as the first refusing condition. That diagnostic did not read the cube
control-file default. The corrected continuation therefore checks that default
anew under its unchanged exact-before gate rather than assuming it is 1.5.
The original apply intent, the refused continuation checkpoint and the completed
diagnostic checkpoint remain immutable. Only a fresh recognized BEFORE result
with the required default can authorize this continuation's own single apply.
The correction does not change application/search modules or provider settings.
