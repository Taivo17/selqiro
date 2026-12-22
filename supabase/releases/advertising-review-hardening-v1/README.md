# Terminal advertising review conflicts

This additive release upgrades the exact accepted advertising link-safety catalog
at source commit `fb7d78a9ca809661063f0ed7e4cf33693ad234c9`. It changes 22 intentional
`AD_DRAFT_CONFLICT` / `AD_REVIEW_CONFLICT` exception sites in 14 existing functions
from SQLSTATE `40001` to PostgREST's terminal HTTP conflict SQLSTATE `PT409`.

Supabase documents that using the serialization-failure code for an application
conflict can make affected PostgREST versions retry a single request indefinitely:
<https://supabase.com/kb/troubleshooting/high-cpu-and-infinite-transaction-retries-when-using-custom-error-codes-in-rpc-functions-77326b>.
The application still rejects an obsolete review; the rejection no longer asks
the database API to retry the same transaction. Genuine PostgreSQL serialization
failures are not intercepted or remapped.

## Retained behavior

The exact-version, saved-draft, current-snapshot, ownership, active-account,
administrator and immutable-asset checks stay unchanged. Editing fields,
replacing/removing either image, or deleting a draft makes its old review stale.
Detail reads return no saved creative for that stale review. Old photo, decision,
AI and link claims return a terminal conflict; late job completions remain stale
without an attached result. Reads never resubmit a review or create a decision.
Removing the main image also requires removing any optional phone reference;
deleting the draft retains the existing tombstone and detaches both images.

Private photo reads still check the exact binding before and after the Storage
read. Matching `PT409` application messages map to the existing public `conflict`
response. An unrecognized message or a genuine `40001` remains an unknown outcome;
the server does not retry it or infer a successful write.

## Exact change and installation

`function-replacements.json` lists every affected signature, original/installed
definition digest and changed-site count. `00_terminal_conflicts.sql` contains the
full accepted definitions with only those error literals changed. Native capture
compares every function definition and the complete before/after catalog.
Privileges, owner roles, settings, tables, indexes, policies and Storage remain
identical. No database rows, jobs, reviews or command receipts are rewritten.

`preflight.sql` and `verify.sql` are read-only. `apply.sql` takes retained release
locks, requires the exact baseline, replaces the allowlisted functions in one
bounded transaction and verifies the entire target catalog before commit. The
installer must confirm the installed catalog in a separate connection. Reapplying
or installing over an unknown catalog is refused. Historical release files and
the pinned CLI remain unchanged.

Use the sealed installer. Install the SQL before deploying the matching application
so new requests receive terminal conflicts immediately. This function replacement
does not cancel statements already running. Local evidence does not establish a
hosted installation, deployed PostgREST version or the duration/cause of an earlier
production CPU incident.

## Reproduction

Use isolated PostgreSQL 17.6 and the existing synthetic fixture runtime:

```sh
ADVERTISING_NATIVE_PG_RUNTIME=/path/to/runtime/node_modules node tests/advertising-review-hardening/sql/capture.mjs
ADVERTISING_NATIVE_PG_RUNTIME=/path/to/runtime/node_modules node --test tests/advertising-review-hardening/sql/*.test.mjs
node --test tests/advertising-review-hardening/server.test.cjs
```

Only an intentional `capture.mjs --write` regenerates the new artifacts. Tests
cover pending/approved reviews across field edits, main/phone replacement and
removal, and draft deletion; late AI/link completion; unchanged current access;
tombstone and upload conflicts; conflicting finish replays; authority and catalog
drift; exact row preservation; one-request transport behavior; and private main/
phone reads becoming stale before or after byte retrieval. They use no hosted
database, advertiser content or external provider calls.
