# Retire two obsolete Storage message policies

This repair removes two obsolete permissive policies from `storage.objects`:

- `Participants can upload message images` (`INSERT`)
- `Participants can view message images` (`SELECT`)

Both expressions directly reference `public.conversation_participants`. The V1
retirement deliberately revoked direct browser privileges on that table. The
remaining policies can therefore make unrelated SOURCE authorization queries
fail with PostgreSQL `42501`, even when the requested bucket is
`listing-publication-private`. A false bucket predicate does not remove a
referenced table's privilege requirement.

The provider's UploadPart authorization uses an upsert permission probe with
`RETURNING`. It consequently needs both INSERT and SELECT policies. Removing
only the obsolete INSERT policy leaves the SELECT dependency and the failure.

## Exact change and safeguards

`apply.sql` performs only the two named `DROP POLICY` statements. It does not
change application rows, objects, function definitions or grants. Existing
restrictive legacy message/media fences and the current SOURCE policy remain.

The three executable templates are generated from `catalog.sql`, `guards.sql`
and `expected-contract.json` by `build_release.py`. The contract pins the 26
Storage policy metadata entries in the accepted 10 December read-only report.
It accepts the exact two-target before state or the complete zero-target after
state. One missing target, changed roles, command, permissiveness or expression
hash is refused. The other 24 Storage policies must match the recorded metadata.

The execution also checks the five involved table owners/RLS settings, the
three retired public-table restrictive fences, browser table and column
privileges remaining closed, and the hosted project/instance settings. A scoped
authority fingerprint binds the surviving policy metadata, involved table and
column ACLs, directly referenced helper definitions/ACLs, relevant role metadata
and memberships, and project settings between the original preflight, apply
and independent verification. This is a scoped contract, not an audit of every
function or relation in the database.

Execution requires `current_user=postgres` and PostgreSQL **17 or newer**
(`server_version_num >= 170000`). The database name is not pinned: the fixed API
project and exact hosted project/instance settings identify the target. The
local PGlite database is named `template1`; the recorded hosted database was
named `postgres`. Neither name alone identifies the intended Selqiro instance.

Apply uses one transaction, a nonblocking advisory lock, table locks on the
involved relations, a two-second lock timeout, a fifteen-second statement
timeout and a twenty-five-second transaction timeout. Drift after the original
preflight causes refusal. Failure after either DROP rolls back the transaction.
An already installed state is a no-op only with a matching full scoped contract.

## Receipts and runner integration

Each SQL response contains one JSON `result` bound to one 32-hex request nonce.
Preflight/verify are read-only; apply is read-write. The apply receipt explicitly
does **not** claim committed success (`apply_committed=false`). The runner must
read `verify.sql` independently after the apply request and compare the original
authority fingerprint before recording committed installation.

The API adapter exports `read_result(raw, operation)`, `trusted(value, phase)`
and `unchanged_contract(after, before)`. `stage` names the operation; `state` is
`before` or `after`. Target fingerprints have the fixed values in
`receipt-pins.json`. The authority fingerprint is measured from the real scoped
catalog. Apply templates contain exactly one of each nonce/authority/target
placeholder; readers contain only the nonce placeholder.

## Validation and evidence boundaries

`tests/sql-tests.mjs` executes the generated SQL in PGlite's PostgreSQL engine.
It covers the real preflight/apply/verify chain, drift refusal, column-only
privilege exposure, refusal of a partial target state,
rollback after each DROP, already-installed idempotency, exact preservation of
surviving policies and synthetic content rows, and refusal of an installed
state whose surviving fence changed. `tests/test_contract.py` validates the
actual SQL receipts and rejects mismatched, duplicate, malformed and
overclaimed responses.

`tests/regression/` preserves the independent 21-case reproduction unchanged.
All 26 Storage policy expressions, roles, commands and permissiveness match
the production report. Table contents and called helper implementations are
synthetic. The test isolates PostgreSQL permission and policy behavior; it does
not exercise a real upload or claim production repair success. The original
read-only diagnostic did not read the retired tables' ACLs. The new preflight
checks their current effective table and column privileges before any change.

Run the local checks from the repository root:

```sh
python3 supabase/repairs/20261210_legacy_storage_policy/build_release.py
node supabase/repairs/20261210_legacy_storage_policy/tests/sql-tests.mjs
python3 -B supabase/repairs/20261210_legacy_storage_policy/tests/test_contract.py
```

The Node test locates a separate scratch PGlite installation through
`SELQIRO_POLICY_AUDIT_WORKSPACE` or `SELQIRO_POLICY_AUDIT_PGLITE_MODULE`. It does
not install or modify application dependencies.

## Primary provider references

The app's provider contract names Supabase Storage v1.83.5. Its immutable source
commit is `c826a70ac6e6f56d3e6033ccb164fb1ff5282570` (16 October 2026). The reports
do not establish the hosted Storage binary's precise version. The relevant
UploadPart authorization/error path is also present in the current repository
source inspected on 10 December.

- [UploadPart authorization before backend transfer](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/storage/protocols/s3/s3-handler.ts#L744-L835): calls `canUpload` with `isUpsert: true` before transferring a part or inserting its metadata.
- [Uploader permission probe](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/storage/uploader.ts#L83-L105): `testPermission` invokes the current-version upsert path.
- [Upsert SQL](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/storage/database/pg.ts#L1369-L1505): uses INSERT, ON CONFLICT DO UPDATE and RETURNING.
- [PostgreSQL error mapping](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/storage/database/errors.ts#L16-L24): `42501` becomes `AccessDenied`; a table-privilege error retains its message.
- [403 status mapping](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/internal/errors/codes.ts#L230-L237) and [S3 response](https://github.com/supabase/storage/blob/c826a70ac6e6f56d3e6033ccb164fb1ff5282570/src/http/routes/s3/error-handler.ts#L83-L85).
- [PostgreSQL policy semantics](https://www.postgresql.org/docs/17/sql-createpolicy.html): policies are selected by table, role and command; SELECT policies also apply to INSERT with RETURNING or ON CONFLICT.
- [PostgreSQL row security privileges](https://www.postgresql.org/docs/17/ddl-rowsecurity.html): policy expressions execute with the querying user's privileges unless an explicit security-definer function provides access.
