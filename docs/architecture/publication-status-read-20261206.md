# Publication status read correction — 6 December 2026

## Purpose and accepted starting point

The ordinary new-listing page can restore an old publication journal and then remain at **Kontrolli tulemust**, even when the previous listing is already public. The user has successfully published two ten-photo listings but cannot reliably open the next form. The correction targets restoration of the existing publication result. It does not declare an unknown publication successful and does not discard its journal to bypass the blocked view.

The accepted Mac baseline is `752e7dd7622df7712ab04b9644cde4b3d02bea1d`, tree `cadb16f2883abf49674027f2ba0cae0e0fc98bb1`, with 2,985 tracked source files. Its actual installation report, source inventory and matching Ready / Production screenshot were accepted before this change. Previous SQL repair packages must not be replayed as part of this installation.

## Observed evidence and limits

The read-only historical investigation completed at 21:36 Europe/Tallinn. It made one bounded historical-log GET and no SQL execution, Storage operation, source edit, deployment or new login. The complete response contained 132 events from the requested 20:10–20:30 Tallinn window:

| Source | Observed result |
| --- | --- |
| Publication status RPC | Six HTTP 500 and three HTTP 200 responses |
| Authentication | 64 HTTP 200 responses |
| Hosted-preview readiness | 29 HTTP 200 responses |
| PostgreSQL errors | Four lock-timeout events (`55P03`) and two statement-timeout events (`57014`) |
| PostgREST errors | The same two timeout categories plus other error events in the bounded window |

The accepted report SHA-256 is `0b3444b488efd21f0b62b91b89a1d0ec942409ea14a59784dc809672c55e862a`. Its bounded, identifier-free repository summary is `docs/continuity/publication-status-observations-20261206.json`. The complete report remains user-provided evidence, not a new repository fixture.

The database and PostgREST log records do not carry matching request or trace identifiers or a known-function tag. Consequently these observations do not identify the exact phone request, blocking row or function. No causal link from a particular database error to a particular status response is asserted. Provider `origin_time` values retain their original unspecified units; they are not used as a phone-duration measurement.

## Client and server waiting limits

The previous outer status read could stop after eight seconds. The server independently allowed up to ten seconds each for authentication, readiness and the status RPC. The client therefore could abandon a legitimate server response before the server-side chain finished. A second automatic read only 250 milliseconds later could start while the earlier database work was still ending.

The new shared configuration keeps the existing server limits and coordinates the enclosing limits:

| Boundary | Maximum wait |
| --- | ---: |
| Client SDK session lookup | 15 seconds |
| Server authentication | 10 seconds |
| Server readiness check | 10 seconds |
| Status RPC | 10 seconds |
| Status HTTP request | 35 seconds |
| Complete client status operation | 55 seconds |

These are ceilings, not intentional delays. A response completes the operation immediately. A timed-out session lookup cannot initiate a late status request. A typed deadline reason wins over an abort callback so that the client retains the actual reason for ending its wait.

Restoration now performs one bounded read. It does not issue the old 250 ms automatic retry. Following an uncertain failure, automatic focus/online restoration for the same actor and request key observes a ten-second cooldown. The cooldown itself does not schedule another request. A deliberate manual check remains possible once the preceding operation has ended.

The existing confirmed-result cache, versioned publication journals, actor and request-key bindings, draft fields, IndexedDB photo originals, exact reset behavior and existing file limits remain in use. A known terminal result still returns without another status read. The correction does not introduce a parallel new-draft slot alongside an unresolved publication. That would require a separate design to avoid sharing the old journal and photo references.

## Bounded failure evidence

For status reads only, the server can preserve a four-field diagnostic record: a fixed format, a finite code, an allowed upstream HTTP status and one of the two relevant SQLSTATE values. Arbitrary database message, detail and hint strings, tokens and identifiers are not returned in it. Invalid records, extra fields, getters and inconsistent code/status combinations are rejected.

SQLSTATE `57014` is represented as `query_canceled`; `55P03` as `lock_not_available`. A SQLSTATE alone cannot establish that the specific cause was a configured statement timeout or lock timeout. The earlier historical-log classifications remain valid as observations of those log messages. Authentication failures keep their existing handling and are not converted into diagnostic status failures.

The ordinary user sees a short explanation. The finite diagnostic record is available only in the expandable failure details and copied report. A failure record never authorizes publication replay, cancellation, journal clearing or a terminal result.

## Database work and row locks

The repair is stored under `supabase/repairs/20261206_publication_status_read/`. Already accepted release and repair files remain unchanged.

`final_receipt` first materializes the exact publication and managed-image family, including relevant unattached additions, and then the objects whose deletion or source-completion proof is required. Each selected object invokes the unchanged authoritative proof once. Published results retain the existing SOURCE counting rule; deleting results still inspect every required object. Unrelated accounts and families do not enter that proof work.

The receipt function also sets `join_collapse_limit=1` locally. Native instrumentation verifies that the setting is active inside its nested proof calls and that PostgreSQL restores the caller's setting afterwards. It does not alter a global planner setting, statement timeout, proof body or publication rule. The exact return JSON is compared against the retained function on synthetic cases.

The new private `require_status_actor_v1` repeats the retained canonical checks in the same order. Only the profile row lock changes from `FOR UPDATE` to `FOR SHARE`. This allows status readers to coexist while retaining conflicts with profile updates and canonical writers. The profile's active identity, identity state, business membership and existing ownership/access checks remain required. The existing attempt `FOR SHARE` and ordinary-versus-horse/service guard remain unchanged. The public journey changes exactly one callee name. Existing write gates continue to use their existing stronger locks.

The helper is callable by its owner only; it receives no public, authenticated, anonymous, service-role or writer EXECUTE grant. Existing function owners, ACLs, OIDs and signatures are retained. The installer checks source definitions and the later accepted authority statements as separate inputs to avoid treating an early default ACL as the deployed baseline.

PostgreSQL documents that `FOR SHARE` conflicts with updates, deletes, `FOR UPDATE` and `FOR NO KEY UPDATE`, while allowing another `FOR SHARE`. Under READ COMMITTED, a waiting lock acquisition re-evaluates an updated row. The correction retains READ COMMITTED enforcement and introduces no later lock upgrade in the status-read path. Existing write callers that invoke status while already holding stronger locks retain those locks.

Primary references:

- PostgreSQL 17 row-lock compatibility: https://www.postgresql.org/docs/17/explicit-locking.html
- PostgreSQL 17 READ COMMITTED behavior: https://www.postgresql.org/docs/17/transaction-iso.html
- PostgreSQL 17 query planning settings: https://www.postgresql.org/docs/17/runtime-config-query.html
- PostgreSQL 17 SQLSTATE names: https://www.postgresql.org/docs/17/errcodes-appendix.html

## Verification

The package contains the exact source pins, test catalogs, reports and independent reviews. Different environments are stated separately:

- The application has a focused 117-test catalog covering client timing, restoration, terminal results, safe transport of errors, server status handling and the user-facing details. The final report names every executed test. A complete TypeScript check was also performed; its provenance states which subsequent diagnostic-only changes occurred. The actual Mac installation runs the final exact catalog and a fresh production build before SQL.
- PostgreSQL 17.6 single-user execution passed 84 behavior checks on synthetic data. They compare receipt and status JSON, actor refusals, isolation and direct-call boundaries, retained proof helpers, exact object-family scope, completed SOURCE files and restoration of the caller's planner setting. The behavior fixture is not a complete deployed database. The separately generated installer uses the authoritative metadata derived from the accepted release and subsequent authority statements.
- The SQL installer has separate native baseline, already-installed, partial state, metadata drift, ownership/grant drift and rollback checks. Its final report is authoritative for the generated apply/verify hashes and catalog. Earlier proof with an incomplete fixture ACL is kept as superseded preparation evidence, not the final deployment contract.
- The combined Mac runtime has 24 focused tests and an independent source review. These use mocked external process, network, Keychain and Git boundaries; they are not presented as an actual Mac deployment.

### Explicit concurrency limit

An actual two-session PostgreSQL test could not start because this execution environment refused the private Unix socket with `Operation not permitted`. It was not retried through TCP or against production. The result is **BLOCKED**, not passed, and is excluded from the 84 passing checks.

The bounded lock change was reviewed using the exact retained authorization body, its known callers and PostgreSQL's documented lock rules. This documents the remaining verification gap; it does not claim that runtime concurrency was exercised. The separate concurrency harness remains available for an environment that permits a disposable local server.

### Local timing observations

On one cold-session synthetic fixture, the full ten-photo status read was approximately 1,094 ms with the retained implementation, 209 ms after limiting the object family, and 55 ms with the local planner setting. These single-sample measurements demonstrate reduced work in that fixture. They are not a production benchmark, phone profile, throughput estimate or promise about the duration of a ten-photo upload.

The user's earlier minute before image sending and roughly minute of sending are separate observations. This change does not establish how much each of those stages will improve. Actual production and phone behavior remain unverified until the new package is applied and the existing blocked view is checked.

## Installation ordering and recovery

The single Mac command verifies the exact accepted source inventory, Git index, branch, remote and existing dependency pins. It applies only the sealed payload and preserves the previous file bytes. The exact focused test catalog, handoff check and one fresh Next production build must pass before the database operation.

The SQL operation is one transaction changing only two existing function implementations and adding one private helper. It checks the complete baseline or exact installed state before DDL and all target/dependency facts after DDL. It performs no content DML or Storage operation. Partial or unknown states stop; a failed postflight rolls back all three function changes. The success receipt is returned after COMMIT.

The Mac runtime records a permanent write intent before starting its database worker. A missing or ambiguous response consumes that intent and cannot cause an automatic SQL retry. An explicitly selected `--verify-only` run can read the fixed catalog with a new bound nonce; it does not apply source changes, run an app build or publish Git changes. Only an exact installed receipt can authorize the later commit and push. A confirmed response is saved before subsequent local guards so that a later local failure does not erase the server evidence.

The database worker reads the cursor's exact private append-only journal checkpoint, verifies its hash and parent/lock bindings, then rechecks the full source inventory and index after reading the existing credential. It makes only its fixed bounded request. Source files, temporary preparation outputs and server responses cannot expand its allowed operation.

The package's final seal audit checks exact file membership, source and proof hashes, the three permitted entry-template substitutions, query bindings and tamper refusal. It does not run the updater. The actual installation report must subsequently confirm the new SQL receipt, local tests/build, commit and push. A matching new Ready / Production and the existing Garaaz status view are the final acceptance steps.

## User acceptance

After the new deployment, open the existing Garaaz new-listing view in the same phone browser. Its automatic check should resolve the preceding result; a confirmed result should offer **Lisa järgmine kuulutus**, which should open the new form. No new listing or ten-photo upload is required just to test this blocked transition. If it still fails, the new finite details should preserve the reason needed for the next diagnosis.

Preserving and resuming drafts remains intentional. Service and job flows will be aligned after the ordinary listing flow is accepted. Account closure, V1 deletion, email/domain activation and unrelated roadmap items remain in their previously agreed scopes.
