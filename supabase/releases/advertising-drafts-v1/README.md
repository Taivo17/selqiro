# Private advertising drafts v1

This additive release stores an owner's advertisement draft and one private image
on the server. It accepts a country target or a selected canonical city with a
10, 25 or 50 km radius. Incomplete drafts can be saved. It does not activate a
campaign, deduct Energy, charge a payment, buy a provider resource, invoke a
moderation provider or place an advertisement in public results.

## Installation boundary

The accepted base is `ca488b7b37bb7d4e1ad4b68bd37ddebd3853b0d8`.
The generated release comprises a read-only `preflight.sql`, one atomic
`apply.sql`, and a separate read-only `verify.sql`. The current accepted installer
runtime and its database receipt format are reused without a control-flow change.
Its historical `news_verified` field means that this entire advertising-draft
catalog matches the sealed after-state. The package adapter changes seven progress
messages and binds the new release directory, selected tests and route list.

The baseline requires exact absence of `advertising_drafts_private`, all matching
public advertising-draft RPC names and the new Storage policy. A partial install,
an unexpected overload or mismatching authority fails before applying changes.
An after-state mismatch rolls back the full transaction, including the Storage
policy. A repeated installer run uses its retained journal and independent
readback rather than replaying an uncertain database write.

The installer checks ordinary table-lock privileges separately from authority to
manage policies on `storage.objects`. It accepts inherited owner-role authority
or the provider's registered SIGHUP-only `supautils.policy_grants` delegation.
A caller-created custom setting with the same spelling is insufficient. No role,
provider setting, existing ACL or existing bucket configuration is changed.

## Retained dependencies and complete new surface

The four retained function definitions are matched to accepted catalogs:

- `auth.role()`, owned by `supabase_auth_admin`;
- `profile_location_private.lock_owner(uuid,uuid)`;
- `profile_location_private.require_account(uuid)`;
- `profile_location_private.valid_location(jsonb)`.

The last three functions retain their exact private ACL and effective API-role
permissions. Required Auth/account/identity/business/Storage columns are typed.
Canonical country and center table metadata includes constraints, indexes, RLS,
ACLs, column defaults and effective API access. The existing
`listing-publication-private` bucket must remain private, capped at 26,214,400
bytes, and allow exactly `application/octet-stream` and `image/webp`.

The new catalog covers the entire private namespace, every public function whose
name matches `advertising_draft`, function definitions and grants, all four
private tables, columns, constraints, indexes, RLS, policies, triggers, rules,
extra types, default ACLs and unexpected schema object categories. It also covers
the exact restrictive Storage policy and matching triggers outside the namespace.
No draft contents, owner rows or Storage object rows are returned by these release
catalog queries. The one bucket configuration row is read.

## Runtime authorization and image lifecycle

The server authenticates the incoming bearer session with Auth.getUser before
calling a service-only RPC. SQL independently rechecks account availability,
active profile and ownership through the retained row-locking helper. All nine
public RPCs are executable only by `service_role`; browser roles cannot access
the private schema or its tables. The server role also has no direct table grants.

A draft uses a compare-and-swap revision. An exact completed command can replay;
a stale or reused command cannot overwrite newer content or revive a deleted
draft. Deletion retains a versioned tombstone. Only an existing canonical city in
the selected country may create the stored location snapshot; browser coordinates
are not accepted as that snapshot.

Image keys are immutable under
`advertising-drafts-v1/<identity UUID>/<photo UUID>.webp` in the existing private
bucket. Reservation is bound to the current draft revision. A single write lease
prevents retries from repeating the Storage write. Successful byte verification
precedes finalization in the server transport. Reading requires the exact current
draft revision and attached image, with server checks on both sides of the object
fetch. An existing permissive Storage policy cannot expose this new prefix to
anonymous or authenticated browser clients.

Cleanup retires at most two old, unreferenced assets in a bounded pass. It observes
the 24-hour grace period, writer deadline and claim recovery delay. A retired
asset cannot be attached or finalized again. The immutable asset ledger survives
owner deletion so retries can still delete the correct object. The server
acknowledges cleanup only after checking provider-side absence.

## Reproducible verification

The native harness uses isolated PostgreSQL 17.6 and synthetic account, identity,
bucket and city rows. It extracts the actual accepted owner/account/location
function definitions and canonical center DDL from verified retained repository
files. Auth.role's exact accepted body is retained in the test fixture. It does not
replace production function hashes with fixture hashes or use simplified owner
authorization stubs.

Set `ADVERTISING_NATIVE_PG_RUNTIME` to a Node modules directory containing `pg`
and `@embedded-postgres/linux-x64`. The current development environment already
has these dependencies; installation is not part of the end-user update.

```sh
node tests/advertising-server/sql/capture.mjs
node --test tests/advertising-server/sql/*.test.mjs
python3 -I -B tests/advertising-server-release/package.test.py
```

To regenerate reviewed catalogs after a deliberate core SQL change:

```sh
node tests/advertising-server/sql/capture.mjs --write
```

The capture first matches the accepted dependency pins, then generates the before
and after catalogs and renders the three phases. It refuses to silently replace
an existing dependency contract with a different one. Native tests cover ownership,
account closure locks, CAS concurrency, tombstones, targets and radius boundaries,
image idempotency, exact read authorization, restrictive Storage behavior, cleanup
retries, drift rejection and atomic rollback. Native policy-authority tests cover
valid inherited ownership and rejection of missing authority or a spoofed setting;
the provider-specific delegation extension itself is checked by the live installer.

Native and offline tests do not establish that the linked hosted project was
updated. That requires the installer's fresh linked-project preflight, one apply,
independent readback and subsequent exact-commit production deployment.
