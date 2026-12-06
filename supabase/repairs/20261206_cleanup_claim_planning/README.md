# Account cleanup claim planning repair

This repair replaces **two existing functions**:

- `public.claim_listing_account_source_cleanup_v1(uuid,uuid)`
- `public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)`

It reduces unnecessary work when the application's existing account cleanup
worker selects its next object. It does not execute that worker during
installation, delete files or rows, raise capacity, change server/role timeouts,
or change the publication and draft user interface.

## Accepted evidence

The exact application baseline is commit
`6ffa0a0320929b448302da68342eaef24a821d6e`, tree
`eeffa9c4759bb3ad863275352b70972f5b5f9553`, comprising 2,944 tracked files.
Its actual installation report and matching Ready / Production screenshot were
accepted. The 269 application checks and build from that installation are not
rerun for this SQL and documentation change.

The read-only database report observed at **2026-12-06 18:00:10 Europe/Tallinn**
has SHA-256
`d5febe1e0d0589302d28198af8d069d6ad5db241af6b07483e04ecf778ff4c79`.
All 14 retained function bodies and the tested metadata/configuration matched
the expected source. PostgreSQL was 17.6 with JIT unavailable. The observed
`authenticator` role had eight-second statement and lock timeouts, and no
explicit override for `service_role` was reported. This is consistent with the
earlier HTTP 500 / SQLSTATE 57014 after approximately 8.28 seconds. It does not
prove the historical request's effective settings, execution plan or waits.

The read-only report did not attest complete function ACLs. This installer's
fresh catalog preflight checks the complete ACL of both functions itself.
The 51 attempts and 166 objects in that report are totals for three accounts,
not Garaaz alone. Simple due-row counts are not permission to delete and must
not be added across overlapping SOURCE and TERMINAL scopes.

## Narrow implementation

Each function first materializes its cheap, account-scoped due candidates.
Complete `object_cleanup_state` and eligibility checks still run before
`ORDER BY enqueued_at, object_id LIMIT 20`. There is deliberately no limit
inside the materialized scope: many earlier ineligible rows must not hide a
later eligible object. SOURCE's additional early `a.state='published'` predicate
is already required by its unchanged eligibility helper.

Both functions add **function-local `join_collapse_limit=1`**. This constrains
join-order planning during the claim and nested proof calls; PostgreSQL restores
the caller's setting on exit. The shared proof helpers do not change, so other
callers such as prepare/capacity do not receive a new helper configuration.
This does not impose a new hard count limit on the account's due work.

The entire existing preselection actor check and each function's `LOOP` through
`END` are preserved byte-for-byte. That retains current/historical identity
checks, account availability where required, context locks, the refreshed
clock, full eligibility recheck, `FOR UPDATE ... SKIP LOCKED`, work keys,
60-second lease, retry accounting and result schema. The SOURCE and TERMINAL
retry-edge differences are preserved; this performance change does not repair
or reinterpret historical exhausted-row behavior.

The latest service-aware SOURCE context helper remains installed. It is not
replaced with the earlier capacity-repair definition. Provider deletion and
the subsequent fresh absence proof still use the existing protected application
worker and recorder. The SOURCE-first handoff to TERMINAL still requires a
literal null SOURCE claim.

## Guarded installation

`source-pins.json` binds the 14 baseline functions to accepted source files.
`build_contract.py` verifies those files and the native catalog evidence, then
generates the fixed SQL and `database-contract.json`. `01_claims.sql` is the
readable module; the installer embeds its exact bytes as base64 to avoid changing
function bodies through quoting.

`apply.sql` performs one bounded transaction. Before changing anything it
requires the selected existing project/instance, PostgreSQL 17, the retained
installer and writer role boundaries, the 12 helper contracts, and both existing
claims' complete expected baseline or complete target contract. The writer must
retain private-schema usage and EXECUTE on every helper directly called by the
two claims. Missing
functions, partial installation, changed body/settings/owner or extra ACLs
stop the transaction. An advisory transaction lock rejects simultaneous runs
of this installer. Existing function OIDs, owner and ACL must survive replacement.

Only the two claim bodies and their additional planner setting can change.
All target facts are checked again before COMMIT. The response is derived from
a separate fresh read-only catalog observation **after the write COMMIT**.
The response binds the release, exact contract and run nonce. An exact already
installed target is a no-op; unknown or mixed state is not accepted.

`verify.sql` is a separate read-only recovery observation. It classifies the
exact contract as `installed`, `baseline` or `drift`, and ends with ROLLBACK.
It never installs anything. The delivered runner durably records its write
intent before reading the existing credential or sending the one fixed request.
A lost or invalid response cannot authorize an automatic repeat of that write.
The separately requested `--verify-only` path may establish the installed target
and let a later runner invocation finish source recording; it cannot clear a
consumed write attempt or automatically retry a baseline result.

The installer does not change account data, cleanup rows, storage or global
settings. `cleanup_dispatched=false` describes its own actions, not a promise
that the concurrently running application cannot make progress.

## Verification and remaining acceptance

The final **27/27 behavior cases** and **14/14 installer gates** passed. Their
exact results are retained in `tests/` and `proof/`. They run in a disposable
PostgreSQL 17.6 fixture using synthetic data,
without a hosted connection or provider request. Behavioral checks cover
candidate equivalence and scope, proof failures, ordinary/horse/service paths,
more than 20 rejected candidates, lease/retry edges and local-setting restoration.
Installer checks cover the hosted-shaped non-superuser role, fresh application,
exact no-op, missing/drifted contracts, postflight rollback and read-only recovery.

The final same-fixture two-sample medians were:

| Selector | Retained | Cheap scoping only | Scoping and local planner setting |
| --- | ---: | ---: | ---: |
| SOURCE | 664.69 ms | 580.67 ms | 19.55 ms |
| TERMINAL | 29.98 ms | 12.45 ms | 7.14 ms |

An earlier run had SOURCE cheap scoping alone slower than the retained selector.
The substantial reduction came from the local planner setting; scoping separately
prevents foreign accounts from entering expensive proofs. These local measurements
are not a production latency guarantee. The fixture has different data and some
narrower indexes than production. Single-user native execution does not test concurrent sessions;
existing lock order and recheck behavior are retained rather than redesigned.
The postflight rollback test uses a labelled fixture-only hash-observation fault
while executing the exact installer SQL, because DDL event triggers are disabled
in single-user mode. It is not a test of concurrent production DDL.

After the actual SQL receipt is accepted, observe the existing bounded cleanup
workflow under **Garaaz → Minu ala**. Only its confirmed results and a fresh
capacity observation can establish released capacity. Phone draft restoration
and ten-photo publication after 6ffa0a0 remain separate, not-yet-tested user
acceptance paths. Services/jobs follow after ordinary listings are accepted.

## Primary technical references

- [PostgreSQL 17: explicit JOIN planning](https://www.postgresql.org/docs/17/explicit-joins.html)
- [PostgreSQL 17: function replacement and function-local settings](https://www.postgresql.org/docs/17/sql-createfunction.html)
- [PostgreSQL 17: CTE materialization](https://www.postgresql.org/docs/17/queries-with.html#QUERIES-WITH-CTE-MATERIALIZATION)
