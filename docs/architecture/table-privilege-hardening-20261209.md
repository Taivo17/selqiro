# Table privilege hardening — 9 December 2026

## Status and reason

This is the next prepared release after accepted commit
`daca1d1c7282481e0cb4ea0e508758500395f776`. It has not been applied to the
hosted database during preparation. The user-side guarded installer must
produce independent committed readback before publishing the source change.

The accepted location-search catalog reports revealed unnecessary table
administration privileges for `anon` and `authenticated`. This release
reduces that authority before introducing geographic search. It does not
activate PostGIS or implement country/distance queries.

The observed grants are a hardening issue, not evidence that an anonymous
visitor can invoke these administrative SQL commands through the normal
Data API. Supabase documents that these operations require a SQL session;
its browser roles cannot sign in directly. RLS is not an alternative to
removing unnecessary table administration privileges.

## Evidence accepted before this change

The media/profile continuation completed one guarded SQL apply, independent
readback, commit and verified push. Earlier tests and build were reused only
after their input and artifact checks; they were not described as new runs.
The user separately supplied matching `daca1d1` Ready / Production and
confirmed Garaaz listings are visible on the public profile.

The exact base is bound to an untruncated GitHub tree, 3320 source files and
the previously sealed final-source SHA-256 map. Current Mac source, index,
dependencies, branch and remote must still be checked before installation.

The original location catalog report remains `CATALOG_LIMIT_EXCEEDED` because
it captured 32 of 33 `listings` ACL entries. A separate bounded supplement
returned `SUPPLEMENT_CONFIRMED` and matched all overlapping metadata. The
missing entry is `UPDATE` for `selqiro_listing_contact_writer_v1`; it must
remain. The original report is neither edited nor retrospectively labelled
complete. Both accepted report hashes are recorded in
`docs/continuity/location-search-metadata-accepted-20261209.json`.

## Exact write scope

| Target | Principals | Privileges removed |
| --- | --- | --- |
| `public.listings` | `anon`, `authenticated` | `TRUNCATE`, `TRIGGER`, `REFERENCES`, `MAINTAIN` |
| `public.listing_images` | `anon`, `authenticated` | `TRUNCATE`, `TRIGGER`, `REFERENCES`, `MAINTAIN` |
| `public.user_blocks` | `anon`, `authenticated` | Same four; only `REFERENCES` and `MAINTAIN` are present in the accepted before ACL |
| Future `public` tables created as `postgres` | `anon`, `authenticated` | Same four default privileges |

The expected delta is **20 existing table ACL tuples and eight postgres
default-ACL tuples removed**. Expected after lists are derived from the exact
accepted before lists, rather than assembled from broad replacement grants.
No `REVOKE ALL`, `CASCADE`, blanket schema revoke or automatic role repair is
part of this change.

The distinct `supabase_admin` default ACL is pinned and remains unchanged.
Supabase reserves that role; `postgres` cannot alter its defaults or assume
its membership. The package does not request such authority. Consequently
this release does not establish reduced defaults for tables created by that
reserved role. Future extension installation needs a separate reviewed plan,
normally using an appropriate non-public extension schema.

Default privileges apply only to future objects created by the named role.
They do not repair existing tables, and an explicit later `GRANT ALL` can
reintroduce authority. The observed absence of corresponding global table
defaults is guarded because schema defaults are additive to global defaults.
Historical migrations remain historical; future grants must be reviewed.

## Application authority preserved

The release keeps `SELECT`, `INSERT`, `UPDATE` and `DELETE` authority exactly
as observed, including any column restrictions. In particular:

- `authenticated` retains `INSERT(blocker_id, blocked_id)` on `user_blocks`,
  even though it has no table-wide `INSERT` there.
- The listing price writer retains the existing price-column update grants.
- The final publication writer retains its listing/image DML permissions.
- The contact writer retains `SELECT`/`UPDATE` on listings and user blocks.
- The block-removal writer retains `SELECT`/`DELETE` on user blocks.
- `service_role`, owners, RLS state, policies, triggers, constraints,
  functions and sequence permissions are preserved within the checked scope.

PostgreSQL table-level revocation also removes corresponding column
privileges. The narrow four-privilege list is therefore material; a broad
revoke including `INSERT` would threaten the intentional blocking contract.
Full column ACLs are compared rather than inferred from table booleans.

The dependency review inspected publication, public-profile/search,
provider-control blocking, contact and message paths. Some functions lock
`user_blocks`, but their authority comes from the existing security-definer
owners. The contact writer keeps table `UPDATE`, which independently permits
table locks. These paths do not depend on browser `MAINTAIN`.

Direct ACL entries alone do not prove effective permission absence: inherited
roles or `PUBLIC` grants can also supply authority. The postcondition checks
effective privileges for both browser roles. An unexpected surviving right
stops and rolls back; unrelated memberships are never repaired implicitly.

## Execution and recovery

The release uses the established Mac guarded installer with a distinct
journal and report prefix `selqiro-oiguste-parandus-20261209`. Its native
credential module is unchanged. No token, database connection string or
application row is included in the exported proof.

The installer verifies the complete known source tree and installed
dependency contract, installs only its pinned payload, then requires the
selected receipt regression suite, generated handoff check and fresh build.
Its source/index/process guards remain active around database and Git steps.

The database preflight is explicitly read-only. The guarded apply binds the
accepted original authority and target fingerprints, uses a single atomic
transaction and compares before/after preservation evidence. All changed
ACLs must match the exact expected state. Lock and statement waits are bounded
within the transaction. An unexpected object, ACL, policy or effective right
is a refusal, not permission to enlarge the scope.

The apply intent is durably recorded **before** sending the one write request.
A timeout or lost response leaves the write outcome unknown. Recovery may
perform independent read-only verification; it must not blindly send another
apply. A later before-state observation does not erase the earlier intent.
Only a matching independently read after-state permits commit/push.

The root JSON report records the selected tests, build, source and database
receipts. At completion or a recorded STOP it prints `SAADA SEE FAIL` with an
absolute path and attempts to select that exact file in Finder. Failure to
open Finder does not change a database outcome; the printed path remains.

## Verification and limits

Preparation passed 23 executable PostgreSQL cases with 51 guarded refusals,
26 dependency-free receipt tests, and 63 installer recovery/transport/source
tests. The Node wrapper ran the real 26-test suite successfully. An independent
review compared 24 captured catalog groups to the original reports and checked
the final SQL hashes. These are preparation results, not hosted execution.

Package evidence separates executable disposable-PostgreSQL tests, strict
receipt tests and installer fault/recovery tests from actual hosted evidence.
The local database fixture contains synthetic rows only. It checks intended
permission loss, retained column/writer authority, rollback on drift and
future `postgres` table defaults. It is not a Supabase load or production test.

The same real receipt rejection suite is run by the dependency-free Node
wrapper on the Mac; no test-only database dependency is installed there.
The existing application source is unchanged. The Mac build confirms the
prepared source can still build, but is not evidence that SQL committed.

This narrow checkpoint is not a complete portal security audit. It does not
claim that every table in the project has minimal grants, that the reserved
creator's defaults were changed, or that all concurrent production catalogue
changes are impossible. Fresh catalog fingerprints detect observed drift;
an unexpected state stops the run. Normal application traffic is not read,
exported or edited by the catalog queries.

After the user supplies the new report and matching Ready / Production,
check publication, public-profile listings and block/unblock through the
existing test accounts. The next development step is geographic search.

## Agreed search and product boundaries

Selected country is a hard search boundary. A location centre belongs to the
same country; nearest eligible offers appear first and can continue farther
within that country without an undocumented radius cap. A Valga centre must
not automatically cross into Latvia. All visibility and user filters apply
before distance ordering and server pagination. Country-only search does not
invent a distance. Incomplete old locations are not silently geocoded or
substituted with a profile location.

The search-first homepage and Kuulutused / Teenused / Töö choices remain the
agreed direction. A promoted item may be in a separate promoted area, but it
also remains once in ordinary matching results with a visible badge/tint and
its applicable filters/order. No ordinary result is removed just to deduplicate
against the separate area. Saved searches, profile introduction, image posts,
followed-profile news, advertising, closure and payments are separate work.

## Primary technical references

- [PostgreSQL 17 REVOKE](https://www.postgresql.org/docs/17/sql-revoke.html)
- [PostgreSQL 17 default privileges](https://www.postgresql.org/docs/17/sql-alterdefaultprivileges.html)
- [PostgreSQL 17 LOCK](https://www.postgresql.org/docs/17/sql-lock.html)
- [Supabase reserved default-privilege limitations](https://supabase.com/kb/troubleshooting/cant-change-the-default-privileges-of-supabase_admin-in-the-public-schema-448af9)
