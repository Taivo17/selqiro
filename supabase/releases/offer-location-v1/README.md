# Offer location V1

ASUKOHT-2 adds confirmed coarse locations to ordinary listings, services and
jobs/tasks without replacing their retained content or publication protocols.
The product contract is in `docs/architecture/offer-location-v1-20261130.md`.

`01_common.sql` owns immutable actor/kind/request location bindings and narrow
owner reads. `02_listing.sql`, `03_service.sql` and `04_job.sql` attach each
domain's current location inside its accepted mutation transaction. Existing
requests cannot acquire a point retroactively. No old content is backfilled.

## Installation boundary

Use the guarded continuation described by
`docs/continuity/OFFER_LOCATION_INSTALL_20261130.et.md`. Do not run individual
parts manually or rerun a released apply script to resolve an unknown outcome.

The baseline combines four independent metadata contracts: the previously
accepted profile foundation, precise business address, job domain, and the
retained listing/service declarations required by these wrappers.

The original 30 November isolated fixture omitted retained production details:
`public.listings.id` is a BY DEFAULT identity; the real row price trigger has
the name `trg_listing_price_guard_v2`; and the publication/price TRUNCATE guards
and listing search-vector trigger already exist. The 1 December read-only
diagnostic showed exactly these differences. Both profile contracts and the
job contract matched. All 53 requested functions, 10 keys, 3 roles, 35 other
columns and 11 common triggers also matched.

The corrected expectation derives that finite delta from four hash-pinned
files at accepted commit `9b338fa7bf1a8c72732a68cc91591872dd84a640` and requires
the derived catalog to equal the diagnostic catalog. It does not accept an
arbitrary observed baseline. `expected-contract.json` records that provenance.
`preflight.sql` must still match the exact current catalog before any write.

The check includes exact function bodies/definitions/configuration/ACLs,
needed columns, uniqueness and retained triggers. It excludes only explicitly
named new location triggers from the old baseline; those are covered by the
complete new-object catalog. User rows are not exported.

`apply.sql` performs one transaction, checks the unchanged baseline and exact
new catalog before COMMIT, then emits its acknowledgement in a new read-only
transaction. `verify.sql` is a separate read-only check. Existing or partial
installation is refused by apply; preflight accepts only absence or the exact
installed catalog. A missing apply acknowledgement is not replaced by verify.

## Reproducible preparation

`dependency-sources.json` records exact retained source and function hashes.
`build_dependency_query.py` validates those files before generating the bounded
dependency query. `job-baseline-expected.json` is a narrow projection of the
accepted job write-fence contract. `build_release.py` validates the accepted
29 November database receipt, 30 November source receipt, isolated capture
inputs and the explicit reviewed baseline input before generating the release
and strict receipt parser. Its five positional inputs are those two receipts,
the dependency capture, the new-object capture, and `reviewed-baseline.json`.
The old four-input invocation is refused.

For deterministic reconstruction of the correction from the unchanged
released SQL, run the generator in a working copy with
`--reviewed-baseline /absolute/path/reviewed-baseline.json`. The reviewed input
is retained with the continuation package evidence. `--source-root` can point
to a read-only copy of its four pinned source files; it otherwise defaults to
the repository. Every current release file must equal its original pinned
bytes or the exact corrected output before any output is written. A second
run produces identical bytes. Released packages remain immutable.

Only the old aggregate baseline constant changes in `preflight.sql`,
`apply.sql`, `verify.sql` and `sql_contract.py`. The four mutation modules,
`changes.sql`, all catalog queries, execution-authority check, transaction
boundaries, release digest and complete after-catalog digest are unchanged.
No SQL is added to create, rename or alter those already existing identities
or triggers in the hosted database.

## Evidence boundaries

The tests under `tests/offer-location-v1` use synthetic accounts/content and
actual retained domain SQL. The release-wrapper fixture intentionally cannot
satisfy the original hosted baseline; it must be rejected. Wrapper cases then
substitute only the baseline projection in memory, leaving all shipped SQL
unchanged, to test rollback, catalog drift, one-shot apply and lost post-COMMIT
acknowledgement. Native tests are serial; simultaneous production load is not
claimed.

The original 49 native cases therefore prove their stated isolated behavior,
not that the old fixture was an exact hosted baseline. The continuation
package separately records finite-delta checks and a targeted native smoke
test of the retained identity and actual triggers; it does not claim a replay
of all 49 cases or a hosted application. Separate browser and focused
application checks cover draft lifecycle, proof transport, expiry, replay and
explicit account/profile context recovery. Production installation and the
real user journey remain separate evidence.
