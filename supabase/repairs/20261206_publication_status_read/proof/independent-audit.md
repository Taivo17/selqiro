# Publication status read: independent safety audit

The reviewed candidate is suitable for the bounded installer, subject to the explicit concurrency evidence limit below. It changes two existing functions and creates one private helper. It does not publish a listing, dispatch cleanup, change table data, widen an API grant, or change the canonical write gate.

## Authority and revocation

The new `require_status_actor_v1` is an invoker helper owned by `postgres`, with only owner EXECUTE. The public journey remains a `postgres` SECURITY DEFINER function callable by `authenticated`; its account, identity and request filters remain exact. The receipt retains its existing `postgres` and final-writer ACL. Existing OIDs are preserved.

The new actor helper retains the expected-user/JWT comparison, READ COMMITTED requirement, hosted preview settings and allowlist locks, active profile identity check, active identity lock, active business-membership lock and the existing identity-access predicate. An independent whitespace-normalized source comparison found only the profile `FOR UPDATE` to `FOR SHARE` change in the canonical actor body, and only the helper call name changed in the journey body. The order of acquired locks is unchanged.

PostgreSQL 17 documents that a shared row lock conflicts with `UPDATE`, `DELETE`, `FOR UPDATE` and `FOR NO KEY UPDATE`, while allowing other shared readers. READ COMMITTED locking reads re-evaluate an updated row after a lock wait. These semantics preserve the active-identity and membership revocation fence while allowing status reads to overlap. The terms wrapper only reads after the journey call; cancellation already holds the canonical stronger write lock; managed-photo commands retain their existing actor/parent locking path.

A two-session experiment could not run: private Unix socket creation was rejected with `Operation not permitted`. There was no TCP fallback or permission bypass. The concurrency conclusion is therefore a source-and-documented-semantics assessment, supported by native actor/ACL/isolation checks, not a claim that simultaneous-session execution passed.

## Receipt and proof preservation

`final_receipt` first selects the requested publication and its exact managed-image family, including unattached child attempts. It then evaluates the unchanged deletion predicate once per scoped object. The JSON schema, publication identity, content-deletion flag and remaining-file count semantics are preserved. Published receipts still report retained published SOURCE files, and deletion receipts retain all relevant objects.

The installer pins the latest Dec4 terminal proof branch as well as the completed SOURCE and ordinary, horse and service retired-WEB branches. An early generator check caught an outdated source reference in the audit inventory; the SQL agent's native fixture had already used the correct Dec4 function. The three nested terminal helpers were added from that existing full catalog. No proof predicate or product SQL was changed to satisfy the check.

## Source-authoritative ACL correction

Independent review found six ACL omissions in the older minimal fixture: the final/contact grants and API closures for the public actor/lock, private actor/preview gate and horse/service retired-file proof helpers. The reviewed product SQL did not change. The SQL author corrected only test setup from the accepted release authority files, captured a fresh before/after catalog and passed narrow authenticated-wrapper and direct-helper-denial checks. The first 17-gate installer run is preserved as superseded authority evidence; the final run below uses the corrected catalog.

The generator now compares each of the **24** baseline functions against a separate source-derived authority map, including the defining SQL and later GRANT/REVOKE modules. It checks exact owner, ACL, language, security mode, volatility and function settings independently of the native fixture. The original baseline migration, rather than a copied test declaration, supplies the identity-access helper. A scan of later ALTER FUNCTION statements found only its explicit original OWNER postgres assignment for these names.

Accepted source has public-schema default grants to postgres and API roles, but no global/private default grant to the final, contact or price writer. Those public-schema grants do not apply to the new private helper. Its explicit API/PUBLIC revoke and exact owner-only postflight remain; an unrecognized live default grant causes complete rollback.

## Installer evidence

All **17** focused native installer gates passed under PostgreSQL 17.6 in a fresh single-user cluster. A distinct bootstrap identity created the hosted-style `postgres NOSUPERUSER` role used by the installer. The gates cover exact baseline installation; existing OID, owner and ACL preservation; body, configuration, owner and grant drift; missing and partial functions; an unexpected overload; the private helper's API-grant denial; postflight rollback; exact-target no-op; read-only baseline/target classification; and caller/role-setting preservation.

The exact installation changed only the two existing function catalog rows plus the new private helper. Table contents, role definitions and role settings remained identical. The successful installed no-op did not rewrite catalog rows. Each apply/verify SQL contains one nonce placeholder and stays below the unchanged 131072-byte request bound. The source contract binds 22 unchanged dependency functions.

The SQL author's separate native report contains **84** passing receipt, actor, ACL, isolation, source-scope and planner checks. Those body/behavior checks preceded the metadata-only fixture ACL correction. The product SQL remained unchanged; the author then captured the corrected catalog and passed narrow authority checks, and this agent repeated only the 17 installer gates. The 84-case suite was not rerun. Local timing evidence is synthetic and is not a measurement of the user's deployment.

Postflight rollback used a disposable-only hash-observation fault for the new receipt body, because single-user PostgreSQL disables DDL event triggers. The installer SQL was not modified for this gate. Both replacements and the new helper rolled back; the built-in was restored before the successful installation and no-op checks.

## Scope limits

The existing canonical actor gate does not have a separate account-lifecycle or `auth.users` availability-row fence. This change retains the existing server Auth and hosted readiness checks and does not claim to add a broader lifecycle guarantee. It also does not identify a particular phone request from the historical logs, raise quotas or timeouts, alter canonical publication/cancellation writes, or clear a browser journal.

## References and exact evidence

- PostgreSQL 17: https://www.postgresql.org/docs/17/explicit-locking.html#LOCKING-ROWS
- PostgreSQL 17: https://www.postgresql.org/docs/17/transaction-iso.html#XACT-READ-COMMITTED
- `proof/source-diff-audit.json`: independent exact actor/journey source comparison.
- `proof/native-status-catalog.json`: corrected native before/after catalog.
- `proof/native-authority-correction.json`: six fixture ACL corrections, fresh catalog and narrow authority-gate evidence.
- `proof/retained-authority-audit.json`: all 24 definition/authority mappings and accepted source hashes.
- `proof/native-status-report.json`: SQL author's 84 focused native checks and blocked concurrency declaration.
- `proof/installer-report.json`: independently executed 17 installer gates and exact source hashes.
- `proof/independent-audit.json`: scope, findings, limitations and evidence hashes.
