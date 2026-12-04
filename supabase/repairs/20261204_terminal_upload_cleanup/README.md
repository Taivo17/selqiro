# Terminal upload cleanup for deleted ordinary listings

This repair adds an authenticated, account-scoped cleanup path for completed,
verified hosted uploads belonging to **deleted ordinary listings**. It does not
run cleanup during installation. A successful installer receipt confirms the
database contract; it does not confirm that provider objects were deleted or
that retained capacity has been released.

## Runtime boundary

The application first uses the existing SOURCE-only cleanup scope. Only a
literal null claim advances its bounded worker to these new RPCs:

| RPC | Arguments | Successful result |
| --- | --- | --- |
| `claim_listing_account_terminal_cleanup_v1` | `p_expected_user_id`, `p_expected_identity_id` | Literal null, or the existing cleanup task with schema version, object ID, work key, exact bucket/path, try count and lease expiry |
| `record_listing_account_terminal_cleanup_v1` | The same actor arguments, `p_object_id`, `p_work_key`, `p_result` | Exact object ID, work key and resulting queue state |

Both RPCs are executable by `service_role` only. Their implementation requires
the existing service-call contract, an available account, the exact current
identity, original actor ownership, and current access to the historical
identity. The accepted account-lifecycle helper locks Auth and account state
before the existing identity guard. Root/origin listing state is locked and
checked again before the lease or completion transition.

Eligible targets require a deleted origin and root, a retained publication
tombstone, completed verified hosted session, exact object and image lineage,
and supported queue reasons. Active public listing/image references exclude a
target even when RLS hides those rows from the non-bypass writer. Service and
horse publications are excluded. Live part-signing windows, multipart uploads,
remaining parts, conflicting object metadata, session problems and legacy
settlement evidence prevent cleanup.

The provider worker must use its existing **DELETE followed by a fresh GET that
confirms absence**, for the exact claimed bucket/path. Only that successful
provider result is recorded as `deleted`; other outcomes retain the existing
retry/attention behavior. The SQL recorder additionally rechecks authoritative
hosted metadata, the live lease, work key and actor boundaries. SQL does not
pretend that an HTTP operation can be independently observed from a function.

## Durable evidence and retained capacity

SOURCE completion reuses the accepted SOURCE proof. WEB completion creates a
new immutable private `terminal_web_cleanup_receipts_v1` row in the same
transaction as the leased queue transition. The receipt binds the actual
session, object, work key, actor, identity and origin/root lineage.

A generic historical WEB row already marked `deleted` cannot receive a new
receipt or obtain retroactive credit through this repair. The recorder requires
a fresh non-deleted queue transition, a live matching lease and current absence.
Receipt update, deletion and truncation are forbidden. Object/upload/parts
reappearance invalidates final absence and therefore prevents capacity credit.

`multipart_object_fully_deleted` gains one new WEB-receipt alternative. Its prior
ordinary, service, horse, auxiliary-receipt and no-multipart alternatives are
preserved verbatim, checked by the generator and executable regression cases.
No quota is increased and no reservation counter is directly edited.

## Installation contract

The accepted baseline is repository `Taivo17/selqiro`, commit
`d1ac589ea697df36f607d4d21e03a81e8dded271`. `dependency-pins.json` records exact
retained function bodies and source-file provenance; the generator verifies
these against the accepted checkout. PostgreSQL minimum version 17 follows
`supabase/releases/listing-publication-hosted-preview-v1/00_preconditions.sql`;
it is not a claim that the current production server version was re-observed.

`apply.sql` is one bounded atomic installation followed by a separate bounded
read-only observation after COMMIT. It verifies retained function bodies,
settings and owners, role boundaries, RLS, exact protected trigger event types,
hosted configuration and metadata views before changing anything. It accepts
only a completely absent new contract or the exact already-installed contract;
partial or drifted installations fail closed. All new function/table/ACL facts
are checked before COMMIT. Successful installation sends the normal PostgREST
schema-cache reload notification inside that transaction.

The three readable SQL modules are embedded in `apply.sql` as base64 literals
decoded by PostgreSQL before execution. This preserves their exact function
body bytes; the generator and manifest pin the original readable modules.

The final result has format `selqiro-terminal-upload-cleanup-install-v1` and
release `terminal-upload-cleanup-20261204`. Its success, function/authority
verification and contract hash are derived from fresh installed-catalog checks.
`cleanup_dispatched` is always false because installation has no cleanup call.
`database-contract.json` contains the exact expected successful result, omitting
only the server-produced observation timestamp. An uncertain transport result
does not authorize an automatic repeat of the mutation. `verify.sql` performs
the bounded read-only contract observation without installing anything.

## Executable verification

`tests/native.py` loads retained function definitions verbatim into a fresh
disposable native PostgreSQL cluster and executes 56 behavioral and boundary
cases. They cover SOURCE/WEB completion, fresh WEB receipts, historical deleted
WEB exclusion, provider-ack retry, leases/backoff, metadata reappearance, actor
and lifecycle revocation, RLS-hidden references, unsupported lineages, private
authority, and preservation of existing finality alternatives.

`tests/installer.py` executes the exact generated installer using a separate
synthetic bootstrap role so that the tested `postgres` role has the hosted
non-superuser/CREATEROLE/BYPASSRLS attributes. Its ten gates cover pristine
preflight, NULL dependency configuration refusal, wrong trigger-event refusal,
retained finality security and extra-ACL drift refusal, fresh installation and derived
post-COMMIT receipt, exact installed no-op, zero
cleanup dispatch, installed-body drift refusal and preservation of that drift.
The repeated install is confined to this disposable idempotency test.

The verified runtime is PostgreSQL 17.6 in single-user mode, with no server,
socket, credential, hosted database or provider request. Exit status alone is
not treated as proof: the harness verifies exact results and scans for database
errors. Single-user execution does **not** test simultaneous-session concurrency;
row locks, SKIP LOCKED, live leases and work-key rechecks are covered structurally
and by sequential stale-state tests. No production recovery is claimed by these
test results.
