# Independent cleanup-claim and installer review

## Result

Accepted for the controlled installation workflow after the two generator fixes
described below. The source change is limited to the existing SOURCE and TERMINAL
claim functions. The final installer passed **14 of 14 targeted native gates**
on PostgreSQL 17.6, executing as the synthetic hosted-style **non-superuser
`postgres` role**. This report does not establish a production installation,
production cleanup success, or a particular production latency.

The reviewer changed only `tests/installer.py` and added this review and the
copied final installer report. The reviewer did not edit `01_claims.sql`, the
contract generator, or generated installation SQL. All investigation and test
execution used local source and disposable databases; no production request,
credential read, cleanup claim, or provider operation was performed by the
installer suite.

## Reviewed source and preserved behavior

Baseline source commit: `6ffa0a0320929b448302da68342eaef24a821d6e`.

Baseline tree: `eeffa9c4759bb3ad863275352b70972f5b5f9553`.

Candidate module: `01_claims.sql`, SHA-256
`a61dda1bbbef69aa7d26ff796e16dce558b4d8188bb88112713522b3c3d3760b`.

| Function | Original body SHA-256 | Candidate body SHA-256 |
| --- | --- | --- |
| `public.claim_listing_account_source_cleanup_v1(uuid,uuid)` | `855fe03a9dd7d41f47495926290ebfe26ffeae8d8ac61572aa8959e0f59ba5d5` | `64ed425cb2c0c4b045d4b64e55f0528c1033d940555ff507f74e8b965bda2e1d` |
| `public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)` | `89e650bd0af7e08d4bed1b80d83093234129f5218466a852b40466ffb9f168bb` | `7439fa2dd067852e9004079f3cebf488e11dae4147f2af17d6d501d80529008a` |

The reviewer independently recomputed these body hashes. Each function's prefix
before candidate selection and the complete `LOOP` through `END` remain
byte-identical to the accepted source.

- Actor and current-identity validation still precede enumeration. SOURCE also
  retains its existing read-committed fence through `require_actor`; TERMINAL
  retains the explicit account-availability and isolation checks.
- A materialized candidate scope now applies actor, kind, reason, attempt state
  and queue-due conditions before the expensive proofs. SOURCE's added cheap
  `state='published'` condition is already an exact conjunct of its retained
  eligibility helper.
- Both complete eligibility proofs and `object_cleanup_state` remain before
  `ORDER BY enqueued_at, object_id LIMIT 20`. The limit is not moved into the
  cheap scope. Later eligible work therefore is not hidden merely by 20 earlier
  cheap candidates that fail their full proof.
- Historical-identity/content locks, refreshed time, the complete locked
  recheck, `FOR UPDATE OF q SKIP LOCKED`, work keys, 60-second leases, retries and
  output schema remain unchanged. Candidate enumeration alone still does not
  authorize provider deletion.
- Sequential actor/context lock order and ordered image-row locks remain
  unchanged. The new materialized query introduces no row-locking join.
- The latest service-aware SOURCE context helper remains the version in
  `supabase/repairs/20261108_service_publication/05_media_bridge.sql`; its service,
  horse and ordinary branches are not replaced with the older helper.
- Existing retry distinctions remain: SOURCE includes pending/retry rows at
  eight tries, whereas TERMINAL excludes those rows. The retained trigger
  rejects a synthetic SOURCE pending/retry-to-attention transition with `55000`;
  an exhausted expired `in_flight` lease can transition to `needs_attention`.
  This performance repair does not alter that prior behavior.
- Published SOURCE proof and deleted-family TERMINAL proof remain distinct.
  The application may proceed from SOURCE to TERMINAL after SOURCE returns
  null; terminal lineage, provider settlement and deletion-receipt requirements
  are unchanged.

`join_collapse_limit=1` is confined to the two claim functions. Shared proof
helpers retain their bodies and configuration, including the published-WEB
helper used by capacity calculation. No global or role planner setting, claim
timeout, capacity quota, table privilege, RLS policy, or cleanup trigger changes.
No additional `from_collapse_limit`, volatility change, or proof-branch rewrite
was justified by the observed evidence.

## Generated-installer findings and corrections

Two concrete issues were detected before the final successful run and corrected
by the generator owner:

1. **OID JSON typing.** The catalog initially emitted `support_function` as the
   JSON string `"0"` from an OID, while the expected contract contained numeric
   `0`. The exact native baseline therefore classified as drift even though
   authority and dependencies matched. The catalog now casts through `bigint`;
   the expected and observed JSON contracts agree.
2. **Required writer execution permission.** A synthetic dependency-owner drift
   and restoration demonstrated that a helper could lose the final writer's
   `EXECUTE` permission while the old verifier still accepted the baseline.
   The guard now requires final-writer execution permission for the seven
   directly called actor/context/eligibility/object-state helpers and requires
   the writer's private-schema usage. A dedicated missing-writer-grant gate now
   proves rejection. The fixture restoration also restores its original grant.

The final installer requires existing exact baseline or exact target claims,
preserves OIDs and full claim ACL/owner metadata, checks the retained helpers
and required authority before and after the change, and rejects partial or
unrecognized installations. Replacement and postflight validation are in one
transaction. The normal receipt is a fresh catalog observation after commit.
The read-only verifier reports `baseline`, `installed`, or `drift` without
installing, claiming work, or touching provider storage.

## Native installer gates

The final `installer-report.json` records these 14 executable gates:

1. Read-only baseline classification preserves the fixture state.
2. Dependency body drift is rejected without a change.
3. Dependency configuration drift is rejected without a change.
4. Dependency owner drift is rejected without a change.
5. An extra dependency API grant is rejected without a change.
6. A missing dependency writer grant is rejected without a change.
7. A missing claim function is rejected without recreating it.
8. An extra PUBLIC claim grant is rejected without changing it.
9. A partial installation with one new and one old claim is rejected.
10. A postflight mismatch rolls back both claim replacements.
11. Exact installation changes only the two function catalog rows, preserving
    their OIDs, owner, ACL and all fixture table data and role settings.
12. Read-only installed classification preserves the fixture state.
13. An exact installed no-op does not rewrite either function catalog row.
14. Apply and verify restore differing caller settings and preserve role-level
    settings.

State comparisons include function catalog hashes, OIDs and transaction IDs;
fixture table content hashes; roles; and database/role settings. The test inputs
are checked against the database contract before and after execution. Each
native command's input/output hashes and observed errors are retained in the
final report. The earlier failed development runs remain outside the candidate
repository and are not represented as successful evidence.

## Final pins

| Item | SHA-256 |
| --- | --- |
| Database contract | `eb02cbf2f8cdc06a59938ef38a67c820e7f1d75d2946eafad7ddbcd6bdfca06e` |
| `apply.sql` | `5e5ed17c425d7224d269f14572e4dec080612e7859e90d2a8be8c0d0d40f52f5` |
| `verify.sql` | `2da7321a804e545c51edd667f735eb3361b95e2108783775b33b441378a608be` |
| `tests/installer.py` | `a19912b0d2f6ad205af14b60fcab22ff2fbb8a8ea47da0ed58c4de8f6a502092` |
| Native fixture SQL | `bc5ef6c438819c6bd2526a8fa14556bca38ba38f42e6aa13edfe2de0fa240772` |

## Evidence limits

- Tests use real PostgreSQL roles, transactions, DDL and catalog observations in
  a fresh single-user PostgreSQL 17.6 cluster. No server/socket or existing
  database is used. Simultaneous-session races, advisory-lock contention and
  production latency are not established by this installer suite.
- PostgreSQL disables DDL event triggers in single-user mode. For the one
  postflight-failure gate, a bootstrap-installed, disposable-only hash wrapper
  deliberately returns an incorrect observation only for the exact new SOURCE
  body. The installer SQL remains unchanged and raises its real postflight
  error; snapshots prove both replacements roll back. The original built-in and
  its OID are restored before the successful-install, no-op and caller-setting
  gates. This is explicit fault injection, not a simultaneous catalog-change
  test.
- The separate native behavioral suite owns claim execution, proof truth tables,
  nested planner-setting observations and comparative synthetic timings. Its
  measured timings are not production timings or a scalability bound; synthetic
  schemas/indexes/statistics differ from production.
- The production read-only report established the retained function bodies,
  metadata and observed timeout settings. It did not attest every claim ACL
  entry. The final installer independently checks the exact full claim ACL.
- The materialized scope removes unrelated rows before expensive proofs but
  does not add a hard bound on the number of the actor's due candidates. Existing
  claim timeouts and post-proof selection semantics remain authoritative.

## Primary documentation consulted

- [PostgreSQL 17: CTE materialization](https://www.postgresql.org/docs/17/queries-with.html#QUERIES-WITH-CTE-MATERIALIZATION)
- [PostgreSQL 17: controlling explicit join planning](https://www.postgresql.org/docs/17/explicit-joins.html)
- [PostgreSQL 17: planner settings](https://www.postgresql.org/docs/17/runtime-config-query.html)
- [PostgreSQL 17: CREATE FUNCTION, replacement and local settings](https://www.postgresql.org/docs/17/sql-createfunction.html)
- [PostgreSQL 17: event triggers and single-user mode](https://www.postgresql.org/docs/17/sql-createeventtrigger.html)
