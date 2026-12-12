# Profile following V2 and legacy retirement

This release provides an authenticated, owner-scoped following action for a public
profile. It creates one new private table and four functions. It does not create
announcements, a News feed, follower counts, public follower lists, or a second
account/profile switcher.

## Wire contract

`public.get_my_profile_follow_v2` takes three required UUID parameters:

- `p_expected_user_id`: the account captured with the request's bearer token.
- `p_expected_identity_id`: the expected currently active acting identity.
- `p_target_identity_id`: the public profile identity being viewed.

`public.set_my_profile_follow_v2` takes those same parameters plus:

- `p_is_following`: the explicit desired boolean, never a toggle.
- `p_expected_revision`: the UUID from the last read, or null for a missing pair.
- `p_next_revision`: a new, nonzero client-generated UUID for this exact attempt.

Both return a JSON object with exactly these nine keys:

```json
{
  "contract": "profile-following-v2",
  "actor_user_id": "00000000-0000-4000-8000-000000000001",
  "actor_identity_id": "00000000-0000-4000-8000-000000000101",
  "target_identity_id": "00000000-0000-4000-8000-000000000102",
  "available": true,
  "can_follow": true,
  "is_following": false,
  "revision": null,
  "outcome": "current"
}
```

GET returns `current` or `unavailable`. A missing pair is false/null. An own,
missing, unavailable or bilaterally blocked target is `unavailable`, with
`available=false`, `can_follow=false`, `is_following=false` and `revision=null`.
It reveals no target account ID or stored following state for an unavailable
profile. An invalid acting account or identity is an error, not an empty success.

SET outcomes:

| Outcome | Meaning | Revision |
| --- | --- | --- |
| `applied` | Desired state differs; saved successfully | `p_next_revision` |
| `unchanged` | Desired state already held; this exact attempt is acknowledged | `p_next_revision` |
| `replayed` | This exact revision and desired state are already current | `p_next_revision` |
| `conflict` | Expected revision is stale; no write occurred | Current stored revision |

Every successful fresh SET stamps the next revision, including a false tombstone
for an absent pair. Unfollow retains that tombstone. A delayed old follow request
therefore cannot overwrite a more recent unfollow. The setter never automatically
retries or toggles. A replay after a newer action returns the current conflict,
not an obsolete historical success response.

After an uncertain write, the client reads again. It may show the current state,
but may identify the original attempt as saved only when its `p_next_revision`
and desired boolean both match the read. A different revision is not proof of
that attempt. A route, account or active-identity change must retire the browser
request; database checks independently enforce the expected account/identity.

SQL errors are bounded identifiers, with no row data:

| Message | SQLSTATE | Meaning |
| --- | --- | --- |
| `PROFILE_FOLLOW_AUTH_CHANGED` | `42501` | Missing/mismatched account or authenticated JWT role |
| `PROFILE_FOLLOW_ACTOR_CHANGED` | `42501` | Active acting identity differs |
| `PROFILE_FOLLOW_FORBIDDEN` | `42501` | Actor unavailable or not the canonical owner |
| `PROFILE_FOLLOW_UNAVAILABLE` | `42501` | SET target is not currently available |
| `PROFILE_FOLLOW_INPUT_INVALID` | `22023` | Null desired state, missing IDs or invalid revision |
| `PROFILE_FOLLOW_READ_COMMITTED_REQUIRED` | `22023` | SET was invoked outside READ COMMITTED |

A lock timeout or network failure still requires read reconciliation. Missing RPC
or release metadata must leave the feature unavailable; there is no legacy RPC
fallback.

## Ownership, visibility and concurrency

Private identities use `identities.user_id`. Business identities use
`business_accounts.owner_user_id`. An acting business owner must also have an
active membership. Membership by itself does not confer owner-scope access.
`identity_profiles.created_by_user_id` is not used as a canonical owner.

The account-availability predicate is the accepted
`account_lifecycle_private.account_is_available`: active account state, positive
revision, no deletion, no active ban and a finite creation timestamp. Target
identity and business must be active, a real identity-profile row must exist, and
neither account may have blocked the other.

GET obtains actor, canonical target, visibility, blocks and pair state in one MVCC
statement. It takes no row locks or SHARE lock on `user_blocks`, so a long caller
transaction does not delay a block writer.

SET takes locks in this order:

1. Both initially resolved Auth accounts in UUID order, `FOR SHARE`.
2. Both account-state rows in UUID order, `FOR SHARE`.
3. Acting account's profile, `FOR SHARE`, fencing active-identity changes.
4. Acting and target identities in UUID order, `FOR SHARE`.
5. Relevant business accounts in UUID order, then acting business membership.
6. Target identity-profile row, `FOR SHARE`.
7. `user_blocks` in SHARE mode, then the directed pair advisory lock and pair row.

The short block-table SHARE lock closes the absent-row/phantom-insert race and
matches the accepted provider-controls order of identity before block table.
It is SET-only, with a two-second lock timeout. Identity locks are shared on both
sides: opposite-direction follow actions do not each hold an actor-exclusive lock
while waiting for the other's identity. Account availability locks follow the
existing `profile_location_private.require_account` order; no existing helper is
changed. SQL entry files also bound the release statement and transaction waits.

If a target's canonical owner changes while a SET acquires its locks, the SET
fails unavailable instead of acquiring a new account out of order. The private
pair stores both canonical account IDs. If a later read sees different ownership,
the old true state is presented as false while retaining the pair revision. Only
a new explicit CAS action may bind the relation to the current owners.

The action means **follow this profile identity with its current canonical owner**.
The contract does not carry a previously observed owner token. Thus an owner
transfer between a completed GET and the subsequent explicit SET may be accepted
under the new owner; transfer alone never reactivates a stored relation. This is
intentional and covered by the ownership-transfer test.

## Legacy closure and least privilege

`profile_following_private.pairs` has RLS enabled, no client policies, no API-role
schema/table/column privileges, and owner-only helpers. Only `authenticated` can
execute the two public RPCs; PUBLIC, anon and service_role cannot. All UUIDs and
canonical ownership are checked inside the security-definer contract.

The same installation transaction revokes all execute grants from PUBLIC, anon,
authenticated and service_role on exactly:

- `get_identity_store_follow_status_v2(uuid,uuid)`
- `get_store_follow_state_identity(uuid,uuid)`
- `get_store_follow_state_identity(uuid)`
- `toggle_store_follow_identity(uuid)`

It also revokes all eight table privileges and independent column privileges for
those roles on `store_follows`. The table, rows, policies, indexes, legacy function
definitions and existing administrator readers remain intact. V2 never reads,
backfills or silently adopts legacy pairs, which the accepted audit found could
contain inconsistent account/identity bindings. Existing administrator readers
continue to describe that retained legacy data; this release does not add V2
following statistics.

## Guarded installation

The accepted source is report SHA-256
`2a2da7dc59dfb6c58a1ca326b7d8bde663e8d045a054194f6247d65b9ab2592d`,
captured on 12 December 2026 at 10:56 Tallinn time. No raw report, execution nonce,
OID or application row is stored in this release's expected metadata files.

Small editable modules are `01-state.sql` through `04-retire.sql`.
`build_release.py` deterministically assembles `changes.sql`, `preflight.sql`,
`apply.sql`, `verify.sql` and `expected-contract.json` from their reviewed metadata
pins. `baseline-before.json` is the accepted catalogue projection;
`baseline-after.json` changes only the intended legacy privileges.
`installed-catalog.json` describes the exact new surface observed in native
PostgreSQL 17.6.

The projection binds the 25 selected old/helper/admin function hashes,
configuration, ownership and ACLs; 10 protected relation shapes and grants;
relevant keys/indexes, schema ACLs, API-role properties and memberships; legacy
policies, constraints, indexes, active-identity trigger and unknown overloads.
Native object OIDs and full function bodies are excluded from normalized pins.
The query does not invoke target functions or export application rows.

Preflight and verify return `before`, `after` or `unknown`. A before state requires
both the exact accepted baseline and an absent new surface. An after state
requires the exact preserved/retired baseline and complete new metadata,
including new function bodies, owners, configuration, ACLs, columns, constraints,
RLS, policies, triggers, indexes and effective API permissions. Drift fails closed.

Apply takes a release advisory lock and a bounded legacy-table lock, repeats the
fresh before check, performs the entire change, and verifies after **inside the
same transaction**. A mismatch rolls back both the new surface and all revokes.
It notifies PostgREST to reload its schema. The acknowledgement is emitted only
after COMMIT, from a new read-only observation. The runner must still perform its
separate verify query. An uncertain apply permits readback only, not an automatic
second apply.

All entry points emit one `result` JSONB column. Its exact ten keys are listed in
`expected-contract.json`. `run_nonce` is the runner's replacement for
`__RUN_NONCE__`. `read_only` describes the complete file, so it is false for apply.
Only after has `following_verified=true` and `legacy_closed=true`.

## Synthetic verification

Run `node tests/profile-following-v1/sql-native.mjs` with existing PostgreSQL 17.6
and `pg` dependencies. `PROFILE_FOLLOWING_PG_RUNTIME` may identify an already
installed node_modules directory. The test does not install packages or contact
a hosted service. It initializes a disposable loopback-only cluster and stops it
in `finally`, checking that its PID file is gone.

The fixture recreates only the selected accepted structure and required helper
bodies. All test users/content are synthetic. Runtime and release operations run
as a non-superuser `postgres` with the observed availability-table rights and RLS
bypass. Real separate connections test same-pair CAS, opposite-direction actions,
block insertion and active-identity switching. The native suite also verifies
exact catalogue projection, baseline drift rejection, after-check rollback,
reapplication refusal, direct API denial, private/business ownership,
unavailable accounts, bilateral blocks, false tombstones, owner transfer,
read reconciliation and preservation of old rows. Results are in
`tests/profile-following-v1/sql-proof.json`.

These are local implementation and concurrency tests. They do not claim a live
Supabase installation, Vercel deployment or browser acceptance of the feature.
