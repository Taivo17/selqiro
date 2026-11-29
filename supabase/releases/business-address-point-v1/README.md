# ASUKOHT-1C — confirmed business address point

This prepared release adds one optional, explicitly confirmed business address
point. The existing profile text, optimistic revision and selected locality or
region remain authoritative. It does not backfill free-text addresses, repurpose
legacy coordinates, change offers or distance search, or complete account closure.

## One profile save

The exact input/output shapes and callers are in `contract.json`.
`get_my_profile_editor_v3` returns `{profile, location, address_point}`; its
`profile` and `location` are the unchanged v2 snapshot. The address point is null
or the eight-field owner representation. The typed `address_text` is trimmed in
the existing profile writer and otherwise retained, including its Unicode
normalization form. Provider labels and source identifiers are bounded and NFC.

`prepare_profile_address_point_v1` is service-only. It rechecks the active
account, selected identity, business owner and active membership and binds the
capability to the current nullable profile revision, full canonical locality,
typed address and provider point. The server must verify Auth and its signed
provider proof before calling it. Direct browser coordinates cannot reach the
save RPC. Capabilities expire after 15 minutes; at most 20 unexpired address
capabilities per account are retained, separately from the existing locality
capability table. Provider requests share the existing locality lookup budget.

`save_my_profile_editor_v3` accepts `keep`, `clear`, or a prepared `selection_id`.
It locks and validates the actor and expected revision, then calls the existing
v2 writer exactly once. That writer delegates the seven text fields to v1 and
updates the sole profile revision. The point's exact locality and address binding
are checked against the actual normalized saved result. A new point requires a
business identity and `exact` visibility. A hidden/city save may keep a previously
confirmed point; public readers withhold it. `keep` rejects changed bindings when
a point exists. Any error after delegation rolls back text, revision, locality,
point and both kinds of capability consumption.

The old v1/v2 functions and their ACLs are unchanged. The new entry points use
the existing account-aware locality owner lock, not the older profile-only lock.
The order remains Auth/account state, active-identity profile, identity,
business/member, identity profile and capability rows. This integrates with the
existing account availability foundation; no account state transition is added.

## Storage and invalidation

The two new tables are in the closed `profile_address_private` schema. RLS is
enabled and all application roles, including `service_role`, lack direct table
privileges. Security definer RPCs explicitly revoke default broad grants and
grant only their intended callers. Private helpers are not application RPCs.

`points` has one row per identity. Its full `bound_location` and point address
are immutable association values, compared to the current authoritative profile
and locality. They are not alternative editable sources. Foreign keys cascade
point removal when either the identity profile or locality row is removed.

Two small triggers protect old writers too:

- A changed `identity_profiles.address_text` removes its old point.
- A changed full `profile_locations.location` removes its old point, including
  a new source identifier or coordinate with identical country/city labels.

The existing country/city invalidation removes the locality row and therefore
also its point. Name, description and media changes do not remove a valid point.
These are scoped location invalidations; they are not an account-erasure workflow.

## Public projection

`get_public_profile_location_v2` uses the same canonical slug reader and exact
identity match as v1. Account availability, active identity/business and both
viewer block directions remain under `get_store_by_slug`. An unavailable
canonical candidate does not fall back to a legacy alias.

An unavailable profile returns null. A readable profile returns exactly
`{identity_id, location, address_point}`. The locality projection is unchanged.
The exact point is returned only for a business with `exact` visibility and
matching current address and full locality. Its five public fields exclude
provider identifiers, capability identifiers and legacy latitude/longitude.
Valid zero coordinates remain valid. Private, hidden or unknown visibility
never publishes a precise point. The public RPC takes no owner locks and works
in a read-only transaction.

## Guarded release protocol

The preserved baseline comes from the accepted 28 November map installation
receipt at commit `ae2f51c`, not a new live database observation. The receipt hash
and evidence boundary are recorded in `expected-contract.json`.

The new baseline copies the prior accepted catalog queries and excludes only
this release's two exact new trigger additions. Both triggers are independently
captured with full definitions, enabled state and location in the new catalog.
All existing functions, grants, tables and earlier triggers remain pinned.
No applied release file is modified.

1. `preflight.sql` reads the exact old baseline and accepts only complete absence
   or the exact already installed new release.
2. `apply.sql` accepts absence and performs one transaction, including before and
   after metadata checks. It makes no user-data backfill.
3. Its acknowledgement is generated in a separate read-only transaction after
   COMMIT. Uncertain output does not authorize automatic mutation replay.
4. `verify.sql` independently verifies the old and new contracts before a caller
   may report database completion.

The bounded six-key receipt parser rejects additional rows or fields, duplicate
keys, wrong phases or hashes, malformed UTF-8 and non-JSON numeric constants.
Preflight and verification use read-only transactions. PostgreSQL 17.6,
execution authority, qualified search paths and bounded timeouts are explicit.

## Isolated preparation evidence

`tests/business-address-point-v1/database-run-native.py` creates a fresh local
PostgreSQL 17.6 instance and stops it after capture or verification. The fixture
loads actual existing profile, account eligibility, locality and map functions
with synthetic accounts and data; the unrelated media helper remains inert.
It never connects to a linked project, reads live user content or calls Geoapify.

The unmodified production preflight must reject the synthetic catalog. Wrapper
tests replace only the expected old-baseline hash in memory; the new SQL, role
grants, trigger contracts, after-contract hash, rollback and post-COMMIT receipt
remain actual. The new targeted suite covers binding, privacy, old-writer
invalidation, one profile revision, capability consumption, CAS and rollback.
Concurrency checks observe real `pg_blocking_pids` waits and an independent
account completing before the first account commits. The account-state update
in the race fixture is synthetic and does not demonstrate a complete closure UI.

Preparation is not a production installation, deployment or external geocoder
acceptance. The actual rollout needs its own current guarded receipt.
