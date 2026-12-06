# Native claim planning evidence

## Scope and provenance

The final focused run uses PostgreSQL 17.6 in a newly initialized disposable
single-user cluster. It starts no server or socket and reads no credentials.
It performs no network, production, Storage-provider, or actual deletion
operation. The exact retained proof functions and cleanup transition trigger
execute against synthetic rows. Mutating claim cases roll back their row and
role changes.

`final-native-report.json` records the 27 passing cases, per-command SQL and
output hashes, exact dependency source pins, and selector timings. Its SHA256 is
`7942e7c84da55581618c1b8ced39c47f578082437a00e37cb6c7fb0c18449e04`.
`final-native-catalog.json` independently captures the before/after catalogs.
The smaller selection, proof-truth, and summary files retain the bounded
results. The report's absolute run directory identifies transient raw logs;
those logs are not required to reproduce the tests.

The baseline fixture is derived from the accepted source inventory at commit
`6ffa0a0320929b448302da68342eaef24a821d6e` and the retained SQL modules named in
the report. `tests/native.py` exposes `build_fixture(source_root,
include_seed=True)` for a separate disposable installer test. It returns the
retained baseline, without installing the repaired two claims.

## What changed

Only the first candidate selector of each account cleanup claim changes.
Cheap actor, object, reason and due-state restrictions are materialized before
the complete eligibility proof. Ordering and the 20-row limit remain after
that proof, so earlier invalid candidates cannot consume the limit. The added
SOURCE `a.state='published'` restriction is already an exact conjunct in the
retained SOURCE proof; deleted and prepared cases are tested explicitly.

Each claim also receives function-local `join_collapse_limit=1`. All function
text outside the selector is byte-identical to the retained definition. The
shared proofs, context helpers, caller permissions, owner, lease/retry rules,
timeouts, final row locks and final rechecks remain unchanged. The final
catalog comparison checks every loaded helper and both claim metadata records.

## Meaningful checks

- Both real full claims execute as `service_role`, obtain the expected
  synthetic capability, and restore the caller's planner setting to 8.
  Nested real proofs see the claim-local setting 1. SOURCE eligibility runs
  five times (four owned candidates plus the locked recheck); TERMINAL runs
  three times (two deleted candidates plus the locked recheck).
- The 80 foreign synthetic SOURCE objects are not evaluated by the scoped
  account claim.
- Ordinary listings, horses, services and attached-image additions pass the
  unchanged SOURCE proofs. Deleted SOURCE and WEB objects pass the TERMINAL
  path. A published-to-deleted handoff reaches the appropriate terminal proof.
- Actor rejection, authenticated-role denial, active leases, future backoff,
  expired eighth leases, and the retained SOURCE versus TERMINAL try-limit
  behavior remain unchanged. The existing normally unreachable pending SOURCE
  try-eight trigger rejection is preserved, rather than silently altered.
- Twenty-six proof-negative variants retain their truth values under both
  planner settings. Both selectors preserve the same ordered 20 eligible
  results after more than 20 earlier ineligible candidates.

## Local performance evidence and limits

The final two-sample median selector execution times, in milliseconds, are:

| Selector | Retained | Cheap scope only | Scope plus local planner setting |
|---|---:|---:|---:|
| SOURCE | 664.69 | 580.67 | 19.55 |
| TERMINAL | 29.98 | 12.45 | 7.14 |

An earlier same-fixture run had the SOURCE cheap-scope-only form slower than
the retained form. The substantial reduction is associated with the local
planner setting, not a claim that materialization alone is always faster.
Cheap scoping separately bounds expensive eligibility to relevant account
candidates.

This fixture has narrower table constraints and independent statistics. Its
timings do not establish production latency, scalability, or the cause of the
observed production 57014 cancellation. Single-user execution does not test
simultaneous-session lock contention. Lock statements and final rechecks are
preserved by exact source comparison. No successful live cleanup is inferred
from these results.

## Reproduction

From the candidate source root, provide a PostgreSQL 17.6 binary directory and
an output directory outside the source inventory:

```sh
python supabase/repairs/20261206_cleanup_claim_planning/tests/native.py \
  --postgres-bin /path/to/postgresql-17.6/bin \
  --source-root "$PWD" \
  --output-dir /path/to/disposable-test-output
```

The final recorded run used the embedded PostgreSQL 17.6 binaries and the
`native-claim-planning-vip4ty3r` disposable cluster identified in the report.
Generated Python bytecode and database directories are test artifacts and are
excluded from the source package.
