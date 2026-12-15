# Photo maintenance read diagnostic — 14 December 2026

The accepted My Area release is `6f10bd2`. The user's screenshot confirms a
separate first-read failure in photo maintenance: HTTP 503 with no summary and
no cleanup report. The browser maps this to `service_unavailable`, stage
`unknown`. It does not retain the 503 body for `owner-cleanup-status`.

This diagnostic makes one bounded CLI request containing one fresh **READ ONLY**
transaction. It ends with ROLLBACK and creates no permanent or temporary database
objects. It does not replay a release, run a cleanup worker, change an active
profile, impersonate an application user, call Storage, or change account data.
The existing CLI transport and reporting wrapper own the local report.

## What the result establishes

- Exact definitions/configuration fingerprints, owners, ACL entries, and known
  role EXECUTE privileges for the summary, actor/readiness gate and its complete
  retained finality chain: 16 functions and three Storage metadata views.
- The installed project/release/instance match as booleans. The report never
  exports their observed values or any user/identity/content IDs.
- Hosted enabled/readiness flags and the existing private bucket's required
  settings, observed by SELECT. No Storage object is modified.
- Relevant current SQL settings and only the five allowlisted configuration
  names for known database roles. Unknown role names become `other`; unknown
  setting values become `unrecognized`.
- The exact inner aggregate from the retained summary function, for at most
  three existing pilot accounts' current active profiles. It returns counts,
  elapsed milliseconds, success/cancellation/error, and SQLSTATE only. Query
  text, error messages, table data, Storage paths, content, and account IDs are
  never part of the result.

The pilot account count stops at a fourth sentinel. `allowed_actor_count=4`
means at least four, and all aggregate observations are skipped. Selection also
has an explicit LIMIT 3 in case the allowlist changes concurrently. Definitions,
view definitions, target and hosted readiness must match before any aggregate.
Each observation rechecks that its actor is still in the existing pilot allowlist
and its selected profile is still active. It never writes either selection.

`metadata.sql` and `observe.sql` are source templates; `build.py` copies the
unchanged aggregate from its exact retained source and emits `diagnostic.sql`
and `expected-contract.json`. The contract includes the complete strict result
schema and source hashes. The sealed runner replaces exactly one nonce token.

## Timing and limits

The metadata statement has a five-second timeout. Each of three separately
bounded aggregate statements has a seven-second timeout. A caught cancellation
retains metadata and permits the next bounded observation; there is no retry of
the canceled aggregate. The read-only transaction has a one-second lock timeout
and a 45-second idle transaction timeout. Those settings are local and roll back.
The wrapper should retain an independent overall command deadline.

The initial `settings.session` values are captured before diagnostic timeout
settings are installed. Role override facts are direct catalog observations;
they do not establish the historical HTTP request's effective configuration.

## What it does not establish

The full `get_my_listing_cleanup_summary_v1` RPC calls `require_actor`, which
acquires row locks through `lock_listing_creation_actor_v1`. Running that RPC in
READ ONLY would fail with SQLSTATE 25006 even on a working installation. This
query deliberately does not execute that gate. It runs only the exact inner
aggregate as the existing `postgres` observer after checking source fingerprints.

A successful aggregate does not prove that the browser's JWT, HTTP readiness
gate, network transport, active-identity locks or request budget succeed. A
failed aggregate identifies a current database-side failure class; it does not
by itself prove the historical screenshot's cause. No deletion or released
capacity is claimed from counters or absence alone.

The SQL repair of 6 December optimized publication receipt/status reads and
cleanup worker claims. It left this summary aggregate and its canonical actor
lock unchanged. Their cost/lock behavior is a concrete investigative lead, not
a confirmed diagnosis.

## Focused native verification

`tests/run_fixture.py` uses a new single-user PostgreSQL 17.6 cluster with local
and host authentication rejected. It starts no network listener and touches no
existing database. The retained finality helpers are loaded from exact source;
fixtures supply synthetic data only.

The recorded 38 passing checks cover matching metadata and known role settings,
three bounded current profiles, exclusion of a foreign account, over-limit
refusal, definition drift, disabled hosted configuration, caught query
cancellation with preserved metadata/later slots, SQLSTATE-only error reporting,
READ ONLY rejection of an injected write, why the full actor-gated RPC cannot
be called in READ ONLY, unchanged synthetic object/queue data, and no persistent
internal GUC. Fault injections are explicitly synthetic test variants; they are
not present in the released query.

`proof/native-result.json` is a sanitized real native result for strict parser
verification. `proof/native-report.json` records those checks and the exact final
query hash. This does not constitute a hosted execution or application test.

A separate focused `--case missing-function` run passed eight checks after
removing the synthetic summary RPC. Its missing owner, language, volatility and
other nullable metadata remain representable under the strict result schema;
metadata completes and every aggregate is skipped. The result and proof are
retained as `proof/native-missing-function-result.json` and
`proof/native-missing-function-report.json`. This follow-up did not rerun the
other 38 checks or change the SQL query bytes.
