# Public first-publication ordering

Focused local PostgreSQL functional tests for
`supabase/repairs/20261210_discovery_publication_order`.

Run with the already available, separately pinned PGlite 0.3.14 package:

```sh
SELQIRO_PGLITE_ROOT=/path/to/@electric-sql/pglite node --test tests/discovery-publication-order/functional.test.mjs
```

`SELQIRO_ORDER_PROOF=/absolute/path/report.json` optionally writes the exact
input hashes, case results and the bounded query-plan proof. This variable does
not alter SQL or relax checks. No dependency installation or network is needed.

The retained discovery fixture executes the exact production projection,
eligibility, card, cursor and search SQL. This focused fixture adds horse
timestamp/status columns and exact retained lifecycle expiry/visibility
predicates. The full publication content/media-finality check is explicitly
represented by `fixture_public`; publication/edit/renewal states are controlled
inputs. These tests do not claim to execute the unchanged publication writers,
native Mac upload, production database or real user browser.

The first case records the original old-draft ordering defect and then applies
the exact candidate `changes.sql` and `backfill.sql`. It verifies corrected order,
unchanged source/location rows and untargeted catalog, old marketplace cursor
rejection, and preservation of old service/job cursors. Further cases cover
physical no-op backfill, first publication, later editing/renewal, status/finality,
country/privacy access, mixed-kind pagination, nearest ties, legacy NULL fallback,
and the retained bounded newest index plan with 5001 synthetic rows.

A synthetic fingerprint receipt is inserted into the real retained
`discovery_private.installation` table before the repair. Its values and row
version must remain identical afterwards. This tests that the historical
installation receipt is not rewritten; the values are fixture data, not a
claim about the production installation fingerprints.

Guarded preflight/apply/independent readback tests are separate from these
functional module tests. Mac installation and real portal acceptance remain
separate evidence boundaries.

## Guarded transaction wrappers

```sh
SELQIRO_PGLITE_ROOT=/path/to/@electric-sql/pglite node --test tests/discovery-publication-order/guarded.test.mjs
```

`SELQIRO_ORDER_GUARD_PROOF=/absolute/path/report.json` optionally records the
wrapper hashes, cases, expected refusals and bounded receipts. Every normal
path executes the complete generated SQL, substituting only its documented
nonce and freshly observed preflight fingerprints. The expected project,
historical release, function definitions, permissions and relation checks are
not weakened or replaced for the fixture.

The local fixture adds explicit synthetic hosted settings and a historical
installation row with the accepted release identity. Its authority/target
receipt values remain synthetic and must be preserved. Tests cover exact
apply and independent readback, physical no-op reapply, invalid bindings,
partial functions, missing backfill, protected-definition drift, wrong project,
invalid timestamps, missing/orphan projection rows, migration capacity and
unexpected triggers, rules or private grants. Every refusal checks that source
rows, projection rows, catalog and existing row versions remain unchanged.

One separately labelled fault case injects a local exception after both target
function replacements and the backfill. It proves PostgreSQL rolls those
changes back together. That modified failure case is distinct from the
unchanged-template success cases. The tests use one database session and do
not claim to exercise hosted concurrency or production lock-wait timing.
