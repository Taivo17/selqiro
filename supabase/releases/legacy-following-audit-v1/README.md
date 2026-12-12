# Legacy following catalog audit

This is a prepared metadata read, not a repair or a V2 following implementation.
`catalog-query.sql` is one fixed `SELECT` over PostgreSQL catalogs. It does not
call any of the inspected application functions or read application/Auth rows.
The named function, relation, column and schema scope and all response bounds
are recorded in `format-contract.json`.

The caller must replace the two `__RUN_NONCE__` literals with the same fresh
32-character lowercase hexadecimal nonce, seal the resulting SQL, and run it
once inside this wrapper:

```sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '15s';
SET LOCAL lock_timeout = '3s';
SET LOCAL search_path = pg_catalog;
-- Fixed catalog-query.sql with the bound nonce.
ROLLBACK;
```

The transport and report parser must verify the nonce, one-row result envelope,
`transaction_read_only = 'on'`, full EOF, exact allowed response keys and size
bounds. A missing object, missing required column, unexpected overload or any
overflow is partial evidence. No retry, write or automatic fallback is implied.
Returned definition hashes are observations, not proof that the historical
baseline is still installed. Missing functions alone are not proof that all
legacy table access has been retired.

## Scope and interpretation

The 25 exact function signatures cover four legacy follow RPCs, two known admin
consumers and their admin guard, Auth identity helpers, active-identity guards,
current profile readers, account availability and the existing owner/provider
controls helpers. Only those functions may return source text. Other overloads
with the same approved names return their signatures only.

The relation scope is ten exact names. `store_follows` supplies its bounded full
column shape, ACL, RLS policy, constraint, index and trigger metadata. The other
relations supply only named ownership/availability columns, relevant
primary/unique/foreign keys and unique indexes. No relationship counts, account
IDs, profile text, actual blocks or follow rows are collected.

Effective privileges are checked separately from direct grants. Function
`EXECUTE` and namespace `USAGE` remain separate fields; table and column
privileges remain separate fields. The five fixed roles plus direct owners and
direct ACL grantees are bounded to 32 roles. Their direct memberships are bounded
to 64. No recursive role or dependency discovery is performed.

`pg_depend` covers direct incoming/outgoing entries for the approved functions,
`store_follows`, its bounded policies and the selected triggers. PostgreSQL does
not catalog every PL/pgSQL or quoted SQL body reference. The explicit two admin
functions and textual source review therefore remain necessary. This read does
not prove live behavior for any browser identity and does not establish that
old account-based rows can be safely converted to identity-based relationships.

## Transport evidence

The existing exact CLI argument contract and five-file 2.117.0 pin are retained
in `docs/continuity/SERVICE_ACCESS.json`. They are historical evidence; a runner
must freshly verify the local files, existing project link and target before
using `db query --file`. Do not replay an old apply script or install/relink a CLI
automatically.

The newer December photo-diagnostic package has useful bounded process/report
helpers, but its old entry point queries application attempts and Storage logs.
It is not this audit's runner. Its accepted database read is recorded in
`docs/continuity/horse-source-diagnostic-accepted-20261210.json`.

## Offline verification

`tests/legacy-following-audit-v1/catalog-fixture.mjs` supports an existing local
PostgreSQL 17 runtime. It can use `postgres --single` with an independently
created empty fixture cluster, so no TCP or Unix socket is required. The fixture
alone creates synthetic roles/tables/functions. Every inspected fixture function
raises if called, proving that successful inspection did not execute it.

`tests/legacy-following-audit-v1/proof.json` records the actual 14 passing native
PostgreSQL 17.6 checks, binary hashes and clean termination. These include PUBLIC
default EXECUTE, inherited and column-specific privileges, separate schema
USAGE, missing helpers, overload isolation, direct dependencies, a real revoke,
per-object limits and the aggregate UTF-8 byte limit. It records no hosted or
Production request.
