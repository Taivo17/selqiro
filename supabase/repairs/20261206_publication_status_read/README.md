# Publication status reads: focused repair

This repair changes the work needed to read an existing publication result and
the profile row lock used by that read. It does not publish, cancel, delete,
clear a browser journal, issue an upload, change a quota, or change a statement
timeout. Apply it only through the separately generated guarded installer.
Already applied release and repair files remain unchanged.

## Receipt work

`01_receipt.sql` retains the exact receipt fields and authoritative deletion
proof. It materializes the requested publication, its exact managed-image
family (including unattached additions), and the objects whose proof is needed.
Each selected object then calls the unchanged
`multipart_object_fully_deleted(uuid)` once. Published results only need the
SOURCE objects counted by the existing `published_source` rule. Deleting
results still examine every object in the family. `IN` preserves the old
semijoin behavior; `NOT fully_deleted` preserves the original SQL NULL behavior.

The function-local `join_collapse_limit=1` reduces the planning work of nested
proof queries. It is not a global setting, a longer timeout, or a replacement
for any ownership, lineage, receipt, or fresh-absence proof. PostgreSQL restores
the caller setting when this function returns. No proof helper is rewritten.

## Status authorization and row locks

`02_status_actor.sql` adds the private, owner-callable
`require_status_actor_v1(uuid,uuid)` and changes exactly one call in
`get_my_listing_publication_journey_v2(uuid,uuid,uuid)` to use it. Existing
canonical `require_actor` and `lock_listing_creation_actor_v1` remain unchanged
for writes and all other callers.

The new helper preserves, in order:

1. READ COMMITTED and the expected authenticated user check.
2. The existing hosted-preview settings, Storage contract, and actor-allowlist
   checks and their shared locks.
3. A nonnull expected identity and the active profile identity check.
4. The active identity shared lock, active business-membership shared lock when
   applicable, and `current_user_has_identity_access`.

The status-only profile lock is `FOR SHARE` instead of `FOR UPDATE`. Its purpose
is to allow another status reader while retaining a conflict with canonical
writers and with updates to `active_identity_id`. It is deliberately not the
weaker `FOR KEY SHARE`. The existing attempt `FOR SHARE` and ordinary-versus-
horse/service routing guard are unchanged. This state-read path performs no
later lock upgrade. The terms wrapper and its two-second lock timeout remain
unchanged. No separate account-lifecycle check is claimed or introduced: the
canonical SQL gate did not contain such a check.

The new private helper has no PUBLIC, anon, authenticated, service-role, or
writer EXECUTE grant. The existing owner-defined public journey calls it. The
existing functions keep their owner, ACL, OID, arguments, result types, and
other catalog metadata; only the declared receipt configuration changes.

## Native evidence

The final single-user PostgreSQL 17.6 run passed 84 executed checks, including:

- Exact receipt JSON in 17 cases, covering published and deleting states, empty
  or missing publications, attached and unattached children, valid terminal
  receipts, missing or wrong receipts, fresh Storage presence, invalid SOURCE
  evidence, missing cleanup, and the retained legacy alternative.
- Exact status JSON in nine cases, including published, cancelled, expired,
  editable, closed-intent, unknown, and another account's request key.
- Twelve before/after actor-denial comparisons, private-helper/API ACL checks,
  READ COMMITTED enforcement, and ordinary-route rejection of horse/service
  attempts.
- Ten completed SOURCE files still producing the exact confirmed receipt.
- Instrumented calls proving that only the three required SOURCE objects in
  one exact family are checked, including the unattached child, with no calls
  for foreign objects; deleting-object proof is called once. The exact proof
  body is delegated unchanged and all instrumentation is rolled back.
- Unchanged retained helper catalogs and canonical write gates.

The timings are individual cold-session observations on the same minimal
synthetic fixture, not a production benchmark or phone profiler:

| Query | Retained | Scoped objects only | Scoped objects + local planner setting |
| --- | ---: | ---: | ---: |
| Receipt for ten photos | 1,109 ms | 196 ms | 54 ms |
| Deleting receipt | 2,009 ms | 50 ms | 12 ms |
| Full terms status for ten photos | 1,094 ms | 209 ms | 55 ms |

The full retained proof bodies execute, but the minimal synthetic tables do
not reproduce production cardinalities, every production index, concurrent
traffic, or the exact phone request. The observations support the work
reduction; they do not prove which production row caused a historical timeout.

### Explicit concurrency limitation

**The real two-session test did not run.** A new disposable cluster initialized
successfully, but this execution environment rejected creation of even its
private Unix socket with `Operation not permitted`. There was no socket retry,
TCP fallback, production access, or test that pretends to establish concurrent
lock behavior. The result is recorded as **BLOCKED**, not passed.

The status-lock boundary was instead independently reviewed against the exact
canonical body and PostgreSQL 17's documented row-lock compatibility. The
repair review accepts this explicit residual verification limit. The two-session
harness remains available for an environment that permits a local server; its
runtime concurrency assertions are not included in the 84 passing checks.

## Reproduction

`tests/native_status_single.py` accepts an existing PostgreSQL binary directory,
the complete repository source root, and an output directory. It creates a new
single-user cluster with both local and host authentication rejected. It does
not connect to an existing database or read credentials.

`tests/native_status.py` plus `native_runner.cjs` are the separate two-session
harness. They additionally require an existing Node executable and `pg` module.
They use a new mode-0700 Unix-socket directory, no TCP listener, and stop their
owned cluster in `finally`. Do not run that harness as a production diagnostic.

The bounded final evidence is in `proof/native-status-report.json`,
`proof/native-status-catalog.json`, `proof/retained-source-provenance.json`, and
`proof/actor-structural-audit.json`. The generated installer must independently
compare installed function and dependency facts before changing SQL.

The 84-case behavior run initially used the older minimal cleanup fixture's
authority grants. Independent installer review found six retained helper ACLs
that that fixture did not reproduce. `tests/authority.sql` now reconstructs the
exact accepted hosted, horse, and service authority for those helpers. A fresh
native catalog run and a narrow authenticated/private-helper gate check passed;
`proof/native-authority-correction.json` records that correction. The final
`native-status-catalog.json` supersedes the earlier minimal-fixture catalog and
is the authority input for the installer. Product SQL and all function bodies
are identical to the 84-case behavior run; that suite was not repeated.
