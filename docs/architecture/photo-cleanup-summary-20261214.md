# Photo-maintenance summary repair — accepted 14 December 2026

## Observed fault and bounded repair

The My Area diagnostic received on 14 December captured one read-only query on
the accepted `main` revision `6f10bd2e1a4e6058451f693d84cb0c373069a8fb`.
Catalog definitions matched. Two of three anonymous profile slots reached the
7-second inner-aggregate deadline with SQLSTATE `57014`; the remaining slot
completed in 1,281 ms. This supported repairing the summary calculation. It
did not establish that old expired listing image URLs caused the fault.

The repair replaces only
`public.get_my_listing_cleanup_summary_v1(uuid,uuid)`. It first calls the existing
`require_actor` guard, then materializes objects belonging to that actor and
identity before evaluating the existing multipart deletion-proof function.
The function-local `join_collapse_limit=1` constrains planning without changing
the caller's session setting. The existing result shape and counter meanings
remain unchanged. The repair does not migrate listing images or modify queue
states, ownership rules, Storage files or quota counters.

The exact SQL is
`supabase/releases/photo-cleanup-summary-v1/changes.sql` (1,807 bytes,
SHA-256 `d96a1c9d741345c8db82841770bdb68b624aaf12c9b1ad93b8aebd1f75bb3add`).
It was extracted from the sealed apply envelope, not reconstructed from prose.

## Installation evidence

The completed report covers 14 December 21:50:38.107–21:51:06.143 UTC
(23:50:38–23:51:06 in Tallinn). It records a confirmed baseline preflight, one
apply request with a durable intent written first, and a separate read-only
verification. The apply preserved the function OID, owner and ACL. Body,
configuration and retained-catalog checks matched the sealed after-contract.
The runner limits an uncertain apply to observation; it does not automatically
repeat the write.

The report contains 43 completed commands: eight five-command Git inspections
and three SQL CLI commands. Each command has a reaped child, no observed live
process-group members and complete streams. Every Git inspection agrees with
clean `main` at `6f10bd2`. The repair performed no app-source write, build,
commit, push or Storage action. Publishing these recovered source files is a
separate later Git operation.

The separate verification produced:

| Anonymous slot | Result | Elapsed | Pending objects | Blocked objects | Needs attention |
| --- | --- | --- | --- | --- | --- |
| 1 | OK | 4,347 ms | 0 | 0 | 0 |
| 2 | OK | 121 ms | 3 | 1 | 0 |
| 3 | OK | 1,996 ms | 3 | 1 | 0 |

Slots are bounded observations, not profile names. These measurements establish
that the sampled aggregate completed after repair; they are not a load test or
a promise of the same timing on future requests. The SQL observer did not
exercise browser authorization or the HTTP gateway.

The user's subsequent screenshots show the My Area maintenance path returning
HTTP 200 for authentication and both claim scopes, with a completed 286 ms pass
and zero confirmed cleanup operations. Both claim scopes returned `no_work`.
The former 503 symptom was absent in that observed pass. A remaining
`pending=3, blocked=1` summary is recorded separately in
`photo-maintenance-backlog-20261214.md`; it is not evidence that the repair
failed or that all photo cleanup has completed.

## Recovery on 15 December

After the scratch workspace reset, the public branch was recovered at
`74803668b2d766b7d9ccb43500ec6b6a42791b45`. The old local-only preparation and
acceptance commits were unavailable. The original ZIP and two original reports
were recovered by their pinned hashes. All 21 archive files were restored
unchanged under `scripts/repairs/photo_cleanup_summary/released/`.

The new offline audit verifies the 19 manifest payloads, bootstrap binding,
eight reused files against `6f10bd2`, extracted SQL bytes, original parser
contracts, three nonce-expanded query hashes, single-write intent, independent
readback and all 43 completion receipts. Thirteen new recovery tests pass.
The actual results and limits are in
`docs/continuity/proofs/photo-cleanup-summary-20261214/recovery-20261215.json`;
the minimized acceptance record is
`docs/continuity/photo-cleanup-summary-accepted-20261214.json`.

The previously reported 77 native tests, 33 runner tests and 81 acceptance-audit
checks remain historical claims: their source/proof files were not recovered
and no rerun is claimed. This recovery also cannot reproduce raw CLI stdout or
stderr from parsed receipts. The three SQL commands each recorded 252 stderr
bytes with the same digest; content is unknown despite confirmed exit zero.
No live database read, installer, app test, build or deployment was repeated.
The old commit trees have not been recreated. Future changes require their own
focused validation against the recovered sources.
