# Table privilege repair continuation — 9 December 2026

## Accepted stop and evidence boundary

The accepted report is 632,492 bytes, SHA-256
`93a473f2c1858df1480949a6068d7cfe19dcb679a46cafeae8fed606542b6ebe`.
Its source package manifest is
`a072f7338c1ca71bf428ad3415cf221247e732bf81c9391b88196ed017d7db3e`.
The Mac run started at 16:40:41 UTC / 18:40:41 Europe/Tallinn. It installed
31 payload paths (seven modified, 24 new), passed the one Node wrapper's
26 Python tests, generated handoff check and Next build. The report records
59 routes and 64 hashed build artifacts. All 332 recorded commands ended
with confirmed cleanup.

The only database request was preflight. It received complete HTTP 400,
163 bytes, SQLSTATE P0001 and the recognized fixed guard
`table_privilege_repair_context_unrecognized`. No apply intent was consumed:
`database_apply_count=0`, `commit=null`, `push=not_run`.

The worker verified source immediately before sending. The report explicitly
records `source_verified_after=false`; no source/index check ran after the
rejected response. The run is accepted as consistent STOP evidence, not as
proof of present source, completed database repair or new deployment.
Fresh continuation checks are mandatory.

## Observed mismatch and bounded correction

The failing SQL guard combines three checks: `current_user='postgres'`,
`current_database()='postgres'` and PostgreSQL major version 17. The returned
guard name alone does not identify which condition failed. The raw failing
execution role was not exported and is not guessed.

The new installer had added HTTP `read_only=true` to preflight and verify.
The prior successfully accepted media/profile continuation used the same
Management API query endpoint with a JSON body containing only `query`.
That accepted preflight (SHA-256
`24d78c44afb083bd1bbdff10c0c5502633166e619d4f683a82bff90f2dfee3ff`)
began `BEGIN READ ONLY`, checked postgres/database and PostgreSQL at least 17, and returned
HTTP 201 with `context_verified=true`.

Supabase documents a read-only execution user for its dedicated read-only
query endpoint and MCP read-only mode. This is distinct from a transaction's
SQL read-only setting; the generic query endpoint documents the boolean flag
but does not specify its exact execution-role mapping.
The role mismatch is a strongly supported explanation, not a direct observation
of this failed request. The correction restores the previously accepted body
`{query}` and does not change any SQL guard or credential. Preflight and verify
still begin `BEGIN READ ONLY`. PostgreSQL enforces this transaction mode even
on the established administrative connection. No `SET ROLE`, membership grant,
alternative credential, weaker accepted user or fallback endpoint is added.

Fresh preflight must itself prove the unchanged context and full catalog
contract. Thus continuation does not rely on the inferred failing role being
correct. Any different context or catalog still stops before an apply.

## Scope and preservation

All 12 table-privilege SQL release files and all five existing test files
remain byte-identical to the stopped package. So do application code, dependency
inputs and the database contract/parser. The SQL write remains exactly the
original narrow removal of 20 table ACL tuples and eight postgres default-ACL
tuples. DML, column privileges, writer/service roles, RLS and the reserved
supabase_admin defaults are preserved as documented in
`table-privilege-hardening-20261209.md`.

Only seven existing continuity/memory documents change in the repository.
Six documents are added: three exact prior state files, their preservation
record, the accepted STOP summary and this continuation design. The combined
payload consists of the original 31 paths plus these six. No application or
SQL test is rerun simply to manufacture a new success label.

The new package and new durable journal are separate from the stopped run.
The prior journal is held under an exclusive read-only lease. Its cursor,
checkpoint bytes, original manifest, successful logs, dependency evidence and
all 64 build artifacts must still match. The complete current source tree,
raw Git index/entries/flags, branch/base, remote and running processes are
checked afresh before any continuation work or external action.

Passed tests/build are labelled `reused_verified` only after those checks.
Their inputs remain bound to the original manifest. The documentation delta
is separately pinned and a fresh generated-handoff check covers that delta.
The earlier report and journal are never relabelled or overwritten. A changed
artifact or an uncertain original checkpoint stops instead of triggering an
automatic rebuild or replay.

## Transaction and publish sequence

1. Acquire the original STOP lease and verify the exact accepted checkpoint.
2. Verify complete present source/index/runtime/dependencies/logs/build output.
3. Install only the pinned continuity delta and check generated handoff.
4. Read the full exact database preflight through the restored API body.
5. If the exact original before-state is confirmed, durably record one apply
   intent, send the original atomic SQL once, and verify through a separate
   read-only request. A fresh continuation requires the exact before-state;
   an already-after state without this continuation’s saved apply intent is
   refused. A saved apply intent permits only independent read-only recovery,
   never another apply.
6. Require the exact after-state and preserved source before commit/push;
   verify published remote commit. Deployment readiness remains a separate
   observation for that resulting commit.

The apply intent is permanent even when a response is lost. Subsequent
continuation may independently read the state but cannot resubmit the write.
Any stopped or uncertain operation preserves both journals for review.

## Verification and release evidence

The original SQL and receipt preparation proofs remain valid for their exact
unchanged bytes. The returned Mac test/build evidence is separately accepted.
New offline continuation tests cover transport body shape, retained SQL
read-only/context guards, refusal before apply, old-checkpoint immutability,
changed source/index/build rejection, independent readback and permanent
single-apply intent. Package proof records the actual final results and hashes.
An independent review checks the final continuation and documentation boundary.

No live database operation is performed during preparation. The actual Mac
continuation must produce the new JSON report. Matching Ready / Production and
normal publication/profile/blocking checks are separate user-side evidence.
The accepted production baseline remains daca1d1 until that evidence arrives.

The sole current command is in `../continuity/HOSTED_PORTAL.md`. Older updater
commands are history. After this bounded repair is accepted, continue country-
bounded nearest-first search; do not activate PostGIS or change application
location data in this recovery.

## Primary references

- [Supabase Management API query](https://supabase.com/docs/reference/api/v1-run-a-query)
- [Supabase read-only query execution user](https://supabase.com/docs/reference/api/v1-read-only-query)
- [Supabase MCP read-only configuration](https://supabase.com/docs/guides/ai-tools/mcp)
- [PostgreSQL 17 SET TRANSACTION](https://www.postgresql.org/docs/17/sql-set-transaction.html)
