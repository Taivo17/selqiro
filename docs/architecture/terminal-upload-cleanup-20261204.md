# Completed uploads of deleted ordinary listings

## Accepted evidence and scope

The accepted application baseline is `d1ac589ea697df36f607d4d21e03a81e8dded271`,
tree `a652a2a849a63c74493e957967919770fd80ea5a`, 2,730 files. Its completed
installation report and matching Vercel Ready / Production screenshot are
accepted. The successful capacity read is summarized in
`docs/continuity/SERVICE_CAPACITY_ACCEPTANCE_20261204.json`.

The read at 2026-12-04 14:57:12 UTC included 17 still-charged objects / 341 MiB.
Account index 1 had six eligible published SOURCE objects / 150 MiB and eight
objects from deleted ordinary listings / 116 MiB: four SOURCE objects / 100 MiB
and four WEB objects / 16 MiB. Account index 3 had three eligible published
SOURCE objects / 75 MiB. This is a bounded eligibility snapshot, not a complete
balance or a provider deletion receipt. Account indices are not profile names;
the aggregate does not establish how many distinct listing attempts exist.

Ten new photos reserve 290 MiB under the accepted contract. The account pending
budget is 300 MiB. Even after clearing account 1's eligible published SOURCE
objects, 116 + 290 = 406 MiB exceeds that budget. The existing account SOURCE
worker selects still-published lineage and cannot select the deleted class.
This missing class is the demonstrated repair target. The original failed
publication's exact HTTP response and the public image latency/failure cause
are not established by this read.

## Fresh eligibility

The new claim is limited to the exact authenticated account and completed,
verified hosted uploads belonging to an already deleted ordinary listing.
Both claim and recording require the current selected identity to remain
available. They also check the historical object identity and membership.
The private actor wrapper reuses the accepted account lifecycle fence before
the existing identity lock: service authority, Auth/account-state locks, then
profile/identity locks. No jobs-private grant is added to the ledger writer.

The protected root publication tombstone must have its publication proof,
deletion timestamp and deleted root attempt. Any attached origin must remain
bound to that root and identity. The public listing and image references must
be absent. Service and horse command roots are explicitly excluded. The
object, slot, kind, bucket, immutable path, source proof and sanitized WEB
intent must agree with the completed, verified hosted session.

Eligibility rejects legacy dispatch/settlement/no-release records, session
problems, unexpired part capability windows, conflicting object metadata,
and upload or part metadata. The existing cleanup queue must be pending or
eligible for a bounded retry. A newly claimed work item has a 60-second lease
and the existing eight-attempt limit. The queue is locked with `SKIP LOCKED`;
the implementation keeps the accepted root/origin/tombstone-before-queue
ordering. Native single-user tests do not establish concurrent-session
behavior.

## Deletion and release evidence

The application reuses the existing exact-object `createCleanupOne` protocol:

1. Claim the fixed account capability and validate the returned UUIDs, lease,
   bucket and full immutable path.
2. Send DELETE for precisely that object, require the bound deletion response,
   then make a fresh authenticated GET with the existing nonce/absence contract.
3. Record the result with the same account, current identity, object and work key.
4. Recheck account authority, deleted lineage, live lease and authoritative
   hosted object/upload/part absence inside the recording transaction.

Only a successful bound record counts as a completed release. A timeout,
revocation, malformed response or uncertain provider outcome leaves durable
queue state for a later bounded pass; it is not guessed to be success.

The existing completed SOURCE deletion proof already supports a deleted
attempt. It is reused. Terminal WEB requires the new private append-only
`terminal_web_cleanup_receipts_v1` table. Its receipt binds the object, hosted
session, work key, actor, identity, origin, root, storage object/version and
deletion timestamp. UPDATE, DELETE and TRUNCATE are rejected. An old generic
WEB `deleted` row without this scoped receipt cannot gain new quota credit.

`multipart_object_fully_deleted` adds the terminal WEB proof as one OR branch;
the accepted service, horse, ordinary retired-WEB, published-SOURCE and legacy
alternatives remain unchanged. The new proof concerns completed hosted logical
deletion and the application's pending reservation accounting. It is not a
physical-volume oracle, account deletion completion or proof of arbitrary
unfinished multipart cancellation. There are no direct Storage-table writes,
counter resets or quota increases.

## Automatic application integration

`createAccountUploadCompletion` executes the existing published SOURCE scope
first and then the new terminal scope. Both share one authenticated account,
one 25-second deadline and a maximum of 20 confirmed completions. A literal
no-work result advances to the next scope; malformed work or an uncertain
completion stops the pass. The old exported `createAccountSourceCompletion`
remains SOURCE-only for existing callers and tests.

Ordinary, service and horse preparation use this shared account recovery only
after a known capacity refusal. After at least one confirmed release they may
retry the identical preparation once, with the same request key, content and
gallery. A second refusal is returned normally. An unknown preparation result
never becomes a retry. Existing post-publication hooks use the same bounded
completion, and confirmed ordinary-listing removal schedules it through the
existing `after` hook. Client disconnection does not cancel that scheduled
pass. Background execution is bounded and not a guarantee of immediate drain;
the next explicit preparation can resume eligible work.

There is no new user-facing cleanup button. Existing currency, form reset,
draft photo persistence, photo-selection acknowledgement, publication receipt,
public visibility and media read rules are preserved.

## Installation contract

The Mac updater is a new bounded release with an explicit database phase.
It requires the exact accepted repository, installed dependency identities,
completed installation receipt and successful capacity-read receipt. It
preserves prior journals and makes backups of replaced files.

The sequence is source application, 107 focused tests, generated handoff check,
fresh build, then one guarded SQL install and verified commit/push. `apply.sql`
checks dependencies, function bodies and authority before mutation. The same
transaction installs the narrowly scoped private table/functions and two
service-role RPCs, checks the installed catalog, and commits. A post-COMMIT
result must match the pinned `database-contract.json`; HTTP success alone does
not suffice. The query bytes and result contract equal the committed repair
sources in the payload.

A durable intent and exclusive worker marker precede existing Keychain
credential access and the single fixed Management API request. No redirect,
automatic query retry, role fallback or login is used. If a response is lost,
the result stays unconfirmed and publication stops. If SQL is already verified
but commit was interrupted, continuation checks saved source/test/build/SQL
evidence and proceeds without repeating those operations. The installer does
not dispatch a Storage DELETE. Runtime recovery begins only in the deployed
updated application when its authorized hooks execute.

## Validation and remaining acceptance

The isolated application passed 107 targeted tests. Real PostgreSQL 17.6 tests
execute the SQL, roles, triggers and rollback paths in a synthetic database;
their exact final cases and source hashes are in the package's `proof/sql`
receipts. The updater passed 24 offline unit cases, including interrupted
continuation and ambiguous outcomes. A fresh Next.js 16.4.6 build passed with
all nine required routes and unchanged checked application source. The first
build's external dependency symlink was rejected by Turbopack; copying the
same retained dependencies into the isolated build root resolved that local
layout issue without installation or configuration changes.

Post-build native browser execution is blocked in this environment: the
Chromium launcher exists but its binary does not, and installed Playwright has
no configured browser executable. No browser PASS is claimed. No production
SQL, credential read, Storage cleanup, new deployment or actual ten-photo
publication took place during preparation. Those require the new Mac receipt,
the same commit in Ready / Production, and the explicit application acceptance
described in the installation document.
