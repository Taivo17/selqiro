# Atomic WEB finalization

This additive release introduces one server capability:

```sql
public.record_listing_multipart_web_ready_v1(
  uuid, uuid, uuid, uuid, uuid, uuid, text, integer
) returns jsonb
```

The named arguments are the expected user, expected identity, attempt, slot,
existing multipart request key, existing WEB job, observed SHA-256 and observed
byte count. It returns exactly the retained verified `session` and ready
`receipt`. There is no new browser authority, provider operation or data model.

The server must first finish the existing bounded authenticated full-object
GET, byte count and hash comparison. The facade then calls the unmodified
`record_listing_multipart_verified_v2` with literal `web`, followed by the
unmodified `record_listing_web_ready_v1`, in one database transaction. A failure
from the second call rolls back the first verification. Existing verified
partial states and completed ready states retain the old idempotent semantics.

The facade is `SECURITY INVOKER`, owned by `postgres`, with only the owner and
`service_role` granted EXECUTE. Its explicit SQL-role check also rejects a
privileged direct call without `SET ROLE service_role`. The two retained
`SECURITY DEFINER` functions execute under their original distinct owners.
Their actor, active identity, business membership, policy snapshot, attempt,
request key, job, object-version and immutable evidence checks remain in place.
Account lifecycle admission at other service callsites is unchanged; this
generic facade does not introduce a separate account lifecycle rule.

## Lock lifetime

The shared context acquires the profile/identity, attempt and policy locks
before the multipart session lock. The ready call reacquires the same context
before taking its WEB-image lock. The older ready API acquires the same actor
and attempt locks before WEB; multipart record/completion/abort operations
acquire attempt before multipart and do not subsequently acquire profile or
WEB-image locks. Existing account cleanup paths retain their actor/context
ordering. The new function keeps the first call's locks until the ready result
commits. A real two-connection native case exercises both directions against
the old ready API, proving the retained two-second lock refusal and rollback.
No provider network work is moved inside the transaction.

## Installation contract

Use the separately sealed updater, not these SQL files manually. The updater
first verifies its accepted Git/source baseline and performs read-only
preflight. The exact base covers 26 retained direct/transitive function facts
and the accepted hosted `auth.uid` facts. The former service fixture and the
current accepted actor pins corroborate those retained sources; they are not
fresh hosted database evidence. Any difference in actual hosted metadata is an
unknown state and stops before mutation.

The installer adds this single function. It changes no existing function,
table, account/content row, trigger, RLS policy, role membership, Storage
configuration or existing ACL. Actual metadata for the public/auth/storage and
publication/account schemas is fingerprinted and compared before and after.
The saved preflight authority fingerprint is also required inside the apply
transaction before CREATE. Relation definitions receive only ACCESS SHARE
preservation locks. The transaction sends `NOTIFY pgrst,'reload schema'` after
its checks, commits, and only then emits a receipt from a read-only query.
A separate verification request must confirm the committed capability.

Each SQL template contains exactly one 32-hex query nonce placeholder. Apply
also contains exactly one 64-hex authority-fingerprint placeholder, bound to
the first durable trusted preflight. Templates are at most 131072 bytes and the
strict Python receipt parser accepts at most 8192 bytes. The JSON envelope is
exactly `[{"result": {...}}]`. The receipt contains metadata hashes and finite
flags, with no account/content rows, identifiers or SQL text. A lost apply
response requires readback; it does not authorize another apply.

The first application rollout opts in only the service server composition.
Ordinary and horse publication still use the old pair. Existing versions keep
working because both old APIs remain. The new application has no fallback to
the old writes when the capability or schema cache is unavailable; it keeps
the same pending attempt for explicit recovery.

## Local proof and limits

`proof/native-report.json` records **30 passing targeted cases** on isolated
PostgreSQL 17.6 with pg 8.16.3. The retained service fixture supplies real
function bodies, roles, RLS, triggers and transactions. Auth, provider metadata
and all rows are synthetic. The original hosted preflight rejects the fixture;
installation cases substitute only its observed fixture base in memory, while
keeping every retained function fact and target pin exact. The native suite
does not perform an HTTP GET or a provider upload. Application tests cover that
separate byte-proof boundary.

`proof/sql-contract-tests.json` records **12 passing parser cases**, including
strict envelopes/booleans/nonces/hashes, unknown states, changed preservation
hashes, byte bounds and the post-COMMIT receipt location. Native execution and
cluster shutdown evidence are in `proof/native-execution.json`.

The checked change removes one database round trip per successful service WEB
image confirmation. It does not establish a phone speed improvement. A matching
new deployment and actual service publication remain separate acceptance steps.
