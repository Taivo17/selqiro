# Job policy form read lock repair — 7 December 2026

Base application commit: `bfbdeadde71b2e0a4bcdf3ffd769b950c5097b32`.
The user's Garaaz phone screenshot reports `policies / lock_not_available / 500`.
The exact blocking production transaction is unknown. The retained SQL shows
that the policy read calls mutation authority, which takes `profiles FOR UPDATE`,
and the mutation policy helper, which takes a policy-catalog `SHARE` table lock.
Both unnecessary read contention paths are reproduced in the isolated tests.

## The one changed function

`01_policy_read.sql` replaces only
`public.get_my_job_policies_v1(uuid,uuid)`. Its body and volatility change to a
`STABLE` read. Its signature, returned envelope, owner, ACL, security mode,
search path, UTC setting and two-second lock timeout stay the same.

All authentication, expected actor/active identity, hosted readiness/allowlist,
private ownership and active business/member checks are retained from the
accepted November 22 owner-list snapshot contract. The policy selection retains
the required general document, 1–20 document bound, locale, job applicability,
consent, active/effective version and unresolved country-policy refusal.
Authorization and returned text use the calling statement's single snapshot;
effective-time filtering uses `statement_timestamp()` for that same read.

The read does not call either write helper and does not take a row or write-level
table lock. An in-progress read may finish using its initial authorization
snapshot while a revocation commits; the next statement sees the revocation.
This is the existing accepted owner-read policy, not a claim that revocation
serializes all previously started reads. A policy text snapshot does not confer
publication permission. New writes still check current locked policy versions
and exact consent before publication.

`jobs_private.require_actor`, `jobs_private.current_policies`,
`jobs_private.accept_policies` and the shared listing authority stay unchanged.
The current account availability fence remains in `jobs_private.mutate` and
`require_available_accounts_v1`. Existing same-key receipt replay and new-write
account admission order stay unchanged. The policy RPC did not previously call
that later write-only account fence, and this repair does not move it.

## Guard and runner contract

The generator checks all eleven preserved dependency definitions plus the
target against both the accepted job/write metadata and the later
`offer-location-v1/job-baseline-expected.json`. This avoids treating the earlier
owner-list repair as the complete current database state.

`preflight.sql`, `apply.sql` and `verify.sql` are the only executable deployment
files. They read metadata and one existing installation-context row, never
account, profile, job, membership, policy-content or message rows. Expected
functions include signatures and overload detection, body hashes, owner, ACL,
volatility, security/search-path and other accepted function properties. Required
authority/policy columns, keys, RLS and authenticated-only RPC execution are
checked. Actual authority metadata is compared unchanged within apply, including
managed Auth, account state and policy relation definitions. Synthetic managed
schemas are not silently promoted to production metadata pins.

Apply uses the fixed release advisory lock, `ACCESS SHARE` relation locks to
protect schema definitions while allowing ordinary row changes, an exact
`before` guard, one `CREATE OR REPLACE FUNCTION`, exact `after` verification and
`NOTIFY pgrst`. It rejects an already installed `after` state. The sole receipt
is emitted from a read-only transaction **after COMMIT**. A separate verify
connection must confirm the same after state. Metadata changes after commit
remain independent operations; this is not a global catalog lock.

Every emitted result contains one substituted 32-hex query nonce. The runner
binds it to the current request. `sql_contract.py` accepts exactly one finite
JSON envelope, at most 8192 bytes, validates stages, booleans, fingerprints and
privacy flags, and rejects duplicate keys, stale shape, unknown verify/apply
states and metadata drift. All receipts have `read_only: true` because the
apply receipt follows the completed schema transaction. Only the apply receipt
has `apply_committed: true`.

A durable single-write intent must precede apply. A lost response authorizes
only separate readback, never another apply. Do not execute source fragments or
replay an older repair. No tables, user rows, accounts, images, policy
acceptances, job receipts, ACLs or memberships are changed by this repair.

## Isolated verification

`tests/native.mjs` uses real PostgreSQL 17.6 and `pg` 8.16.3 on loopback only.
It creates its own disposable cluster and stops it after testing. No hosted
service or real user data is used. It runs actual retained authority, policy,
job and account-write functions; explicit fixture substitutions are recorded in
`proof/native-report.json`. The unmodified production preflight must reject the
synthetic fixture. Native guard tests adapt only expected base metadata; the
exact production target before/after body and ACL pins remain unchanged.

Tests cover old failure reproduction under held profile/policy locks, matching
old/new envelopes and refusal behavior, a read-only transaction, immediate new
reads under those locks, retained writer/consent locking, real overlapping
snapshot and revocation behavior, ACL drift, apply rollback, unchanged authority
metadata, post-commit receipt, independent verify and repeat-apply refusal.
`tests/test_sql_contract.py` covers the strict receipt boundary.

To reproduce, set `SELQIRO_TEST_RUNTIME` to an existing local runtime containing
the exact test packages, then run `node tests/native.mjs` from this directory.
The runtime is a preparation dependency, not a portal or Mac dependency.
Run the receipt tests with `python3 -B -m unittest discover -s tests -p
test_sql_contract.py`. Preparation results do not prove a Mac installation or
the next phone test.
