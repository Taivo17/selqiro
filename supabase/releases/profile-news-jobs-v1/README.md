# Jobs and current publisher avatars in News

This incremental release adds published jobs and tasks to the active-profile
News feed on source base `6fa50f80dd0f6ecb6221c08d3cc081eca3c189fc`.
The application uses `profile-news-v3` and four new `_v3` read RPCs. The installed
v1/v2 readers, ledgers, view tokens, grants and capture triggers remain unchanged.
The shared `publisher(uuid)` helper intentionally changes its avatar projection
to the existing canonical public profile-media resolver. This database release
can be installed before the new application; retained readers keep their shapes.

## Publication and visibility

The new immutable `job_events` table stores a job reference, identity, canonical
owner, saved first-publication time, publication transaction ID and the final
request's actor/key. It contains no copied description, policy text or media path.

Capture runs after insertion of an existing completed `jobs_private.requests`
row for the canonical `publish` operation. It verifies the source identity,
request fingerprint, result/actor/key binding, revision progression, published
status and the exact saved first-publication time. It does not treat an unreceipted
source update as a completed publication. The accepted job writer publishes a
draft once and preserves its `published_at` during edits, renewals and subsequent
status changes. News preserves the same event and ordering through those changes.

A reference-only backfill uses saved `public.jobs.published_at` when a matching
completed publication request still exists. It captures valid published, paused
and closed history; draft, removed, receiptless or mismatched records are omitted.
No creation, update, renewal or installation timestamp substitutes for publication.
The accepted public predicates hide paused, closed and expired jobs, including
on existing News snapshots. Backfill does not make old jobs newly current.

Historical requests identify the publishing actor, not a historical business
owner. Existing valid history is therefore bound once to the canonical owner at
installation, with its original publication time. Once captured, that owner is
immutable. Later transfer, re-follow or backfill replay cannot adopt old events.
A non-owner business member can publish without becoming the event owner; later
member removal does not retract otherwise public business-owned jobs.

Reads recheck the canonical job public/account/block predicates, News author and
hide controls, original identity/owner/time, final request and permanent-removal
receipt. Jobs include on-site, remote and hybrid work as well as tasks. News does
not inherit the Discovery locality selector, which would otherwise exclude remote
jobs from a default query.

The job card keeps the existing `PublicJob` wire contract and parser. Its preview
description is limited to 280 Unicode characters and trims the same outer
whitespace characters as JavaScript `String.trim`, including truncation at a
newline or tab. Full source descriptions remain unchanged and open in job detail.

## Publisher logos

All News publisher and publisher-collection responses call
`profile_media_private.slot_url(identity,'avatar')` through the shared helper.
Managed active avatars override old inline or legacy pointers. Managed removal,
missing/inactive/wrong-slot assets remain `NULL`; News does not independently
coalesce a stale legacy URL back into view. The canonical helper alone retains
its supported unmanaged legacy fallback.

Current media is resolved on each read. Updating a logo does not create another
News event or move a publisher. Existing snapshot membership and publication
order remain stable. Job employer logos already use that same canonical resolver.
The change does not upload, rewrite or remove any profile image or Storage object.

## Version and pagination

The private `events_v3` view unions the accepted v2 event view with job events.
Separate `views_v3`, readers and typed cursors prevent cross-version token reuse.
The existing 168-hour windows, snapshot frontier, profile/follow scope, first
publication ordering and 30-minute view expiry remain in force.

Each publisher can have four product/horse previews, four service previews, four
job previews and one announcement preview, with independent continuation flags.
A job-only group is valid. The new `jobs` collection contains up to 24 jobs per
page; publisher pages contain up to 10 groups. Canonical nonzero UUID support
matches the existing job parser without imposing a new UUID-version constraint.

## Guarded installation

`preflight.sql`, `apply.sql` and `verify.sql` preserve the generic
`selqiro-profile-news-release-v1` receipt protocol. Distinct catalog hashes and
the package manifest identify this release. The CLI pin is copied unchanged from
the accepted service News release. `build_release.py` seals modules and envelopes.

The metadata gate binds:

- the full accepted v1/v2 News schema, functions, relations, grants and triggers;
- 30 accepted dependencies, including canonical job readers, retained mutation,
  permanent-removal guards and the current three profile-media helpers;
- 152 required source-column types and five retained source guards;
- the additive job/v3 relations, view definitions, row security, private and public
  execution privileges, and the intentional shared publisher-helper change.

Six older job dependency catalogs record body hashes and complete callable
metadata. `job-dependency-basis.json` preserves those independently accepted facts.
The native release test first checks them exactly, then derives and verifies the
full `pg_get_functiondef` pins used by the hosted metadata gate. Other function
pins are taken directly from accepted exact-definition catalogs. The combined
before hash differs from the previous release because its dependency scope grows;
the entire installed News inventory is independently compared with the accepted
service News after-catalog before accepting this new baseline.

Apply takes source locks on `public.jobs` and `jobs_private.requests`, closes the
capture/backfill boundary, checks the exact before state, runs one transaction,
checks the exact after state and commits. An injected after-state mismatch is
proven to roll back the entire change. An already installed state is a verified
no-op in the installer; direct repeat apply refuses the changed baseline. No
hosted database or account writes are performed by local verification.

## Local verification and boundaries

```sh
PROFILE_NEWS_PG_RUNTIME=/path/to/runtime/node_modules node tests/profile-news-jobs-v1/native.mjs
PROFILE_NEWS_PG_RUNTIME=/path/to/runtime/node_modules node tests/profile-news-jobs-v1/release.mjs
```

The fixture executes accepted canonical job content/public visibility/projection,
removal guards and profile-media readers in native PostgreSQL 17.6 with synthetic
rows. Completed job publication request rows are constructed in the exact accepted
writer shape. Actor/policy admission and the full retained writer transaction are
not reimplemented or claimed as new end-to-end coverage. The accepted mutation
body and callable metadata are independently pinned. Service/horse/Storage
subsystem witnesses retain their earlier test boundaries. The native suite also
passes every successful new reply through the actual shared TypeScript News and
job parsers. Local timings are fixture measurements, not hosted load guarantees.
