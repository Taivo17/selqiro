# Atomic SOURCE verification and WEB claim

This additive release provides one server capability:

```sql
public.record_listing_multipart_source_claim_v1(
  uuid, uuid, uuid, uuid, uuid, text, integer
) returns jsonb
```

Its arguments are expected user, expected identity, attempt, slot, the existing
multipart request key, observed SOURCE SHA-256 and observed SOURCE byte count.
It returns exactly `session` and `claim`. The claim is the retained WEB claim
object, including its binding, state, processing permission, claim ID, deadline,
intent and receipt. The request key remains the slot's client file ID.

The server first performs the existing bounded authenticated full-object SOURCE
GET, byte count and hash comparison. The facade then invokes the unmodified
`record_listing_multipart_verified_v2` with literal `source`, followed by the
unmodified `claim_listing_web_image_v1` in one transaction. Failure of the second
call rolls back the first verification. A fresh returned claim still precedes
native sanitization. The application checks that the returned SOURCE session
equals the observed completed session with only `verified` set to true, and
continues through the existing claim, intent, WEB byte readback and ready-receipt
validation.

The facade is `SECURITY INVOKER`, owned by `postgres`, and grants EXECUTE only to
its owner and `service_role`. Its explicit actual-SQL-role check also rejects a
privileged direct call without `SET ROLE service_role`. It adds no private-schema
or table privilege. The two retained `SECURITY DEFINER` APIs keep their separate
owners and all actor, active identity, business membership, policy, attempt,
request key, source object/version and immutable-evidence checks. Both existing
horse and service WEB request-key INSERT guards remain in force.

## Replay and lock lifetime

The wrapper returns an existing processing claim with `process_allowed=false`;
neither an expired deadline nor an uncertain earlier reply permits takeover.
Existing prepared and ready states retain their intent, job and receipt IDs.
An already verified SOURCE record retains its verification evidence. Missing
capability, malformed output or an unknown RPC outcome leaves the same pending
attempt; the new server path never falls back to the old pair of writes.

The verified-record call takes the existing actor/identity, attempt and policy
locks before multipart state. The claim call reacquires the same context before
WEB state. The first call's locks live until both transitions commit. The old
claim path also starts with the actor/attempt context. Native tests exercise both
directions with separate connections and the retained two-second lock refusal.
No provider network operation or native decoder runs inside this transaction.

## Installation contract

Use the separately sealed updater, not these SQL files manually. Preflight is a
read-only comparison of **31 exact retained function facts**, accepted hosted
`auth.uid` facts, required actor context and trigger event types. The dependency
set includes the already accepted atomic WEB wrapper and the two real request-key
guards. Current source declarations and an isolated PostgreSQL catalog corroborate
every pinned function body, owner and ACL; they are not fresh hosted evidence.
The installer must observe the exact hosted base before it changes anything.
Any difference is an unknown state and stops before mutation.

The apply transaction adds this function only. It alters no retained function,
table, account/content row, trigger, RLS policy, role membership, Storage setting
or existing grant. Actual authorization and schema metadata is fingerprinted
before and after. The apply transaction requires the authority fingerprint saved
from the first trusted preflight, takes only ACCESS SHARE relation preservation
locks, checks the resulting function, and sends `NOTIFY pgrst,'reload schema'`.
Its metadata-only receipt is emitted after COMMIT; a separate read-only request
must verify the committed result. A lost apply reply requires readback and never
authorizes another apply.

Each SQL template has one 32-hex query nonce placeholder. Apply also has one
64-hex authority-fingerprint placeholder. Templates are bounded to 131072 bytes;
the strict Python receipt parser accepts at most 8192 bytes and the exact
`[{"result": {...}}]` envelope. Receipts contain hashes and finite flags, no
account/content rows, identifiers or SQL text.

## Local proof and timing limits

`proof/native-report.json` records **37 passing cases** on isolated PostgreSQL
17.6 with pg 8.16.3. The fixture loads real retained service declarations, roles,
RLS, triggers and transactions, followed by the already accepted atomic WEB
declaration. Auth, provider metadata and all rows are synthetic. Hosted preflight
rejects that synthetic auth; install tests substitute only the observed fixture
base in memory. All 31 retained function facts and the new target remain exact.
The second-half rollback case temporarily revokes the old claim's EXECUTE grant
inside a disposable test transaction; it keeps every real key and immutability
trigger enabled. A separate case proves the real service key guard rejects an
inconsistent key. No HTTP GET, provider upload or production query occurs here.

`proof/sql-contract-tests.json` records **12 passing receipt-parser cases** for
strict envelopes, booleans, nonces, hashes, byte bounds, unknown states and
post-COMMIT receipt placement. Execution and cluster shutdown evidence is in
`proof/native-execution.json`. Application tests cover genuine bounded HTTP
read/hash behavior against synthetic edges, malformed combined responses,
pending/ready/prepared states, explicit recovery and no extra image writes.

Only service composition opts into this SOURCE wrapper. Ordinary and horse
publication retain their separate SOURCE calls. The accepted atomic WEB
finalization remains enabled for services. Image sizes, image quality, native
processing, concurrency, publication journals and final publication are unchanged.

The change removes one database round trip per successful service photo SOURCE
verification/claim. `source_read` now measures SOURCE byte readback/hash only;
the verified record moves into the combined `web_session` duration. Client
`image_verify` and total elapsed time keep their meanings; server stages remain
nested within client requests and must not be added again. Actual user timing
after matching deployment is required to establish the observed speed change.
