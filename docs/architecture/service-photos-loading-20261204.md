# TEENUS-FOTO-1 — service photo recovery and public image loading

Prepared on 4 December 2026 against accepted commit
`db0871d8bbaf937296378a2d83f55722e3e5b0b1`. This document describes the
candidate change. A prepared package is not evidence of deployment.

## Observed failures and what is established

The exact uploaded installer receipt accepts db0871d, its 166 tests and build,
and verified Git push. The user's deployment screenshot independently shows
the same commit Ready / Production. The receipt contains no failed photo
request trace.

The user could not publish a service with ten photos, could not resume it,
lost the browser's selected photo files after reopening, and found Publish
disabled after selecting one replacement photo. The previous form required a
separate photo-review acknowledgement. Its recovery journal contained file
metadata, while the actual prepared bytes lived only in memory.

An anonymous read of the production services page also reproduced broken
recent managed-media images. One failed list image opened when requested
individually; after a page reload all seven managed-media images in the
observed result set failed. Older direct-public-bucket images behaved
differently. This observation establishes the failure, not its HTTP status,
backend stage, latency distribution or capacity cause. No production service
was created, changed or deleted during investigation.

## Durable service photo recovery

`serviceDraftPhotoStore.ts` stores prepared Blobs in IndexedDB when a service
publication request has its durable command and file preparations. Merely
selecting a file before beginning publication is not an autosave guarantee.
The database contains no original filenames, credentials or signed upload
URLs. Its key is the actor, active identity, edited service (or create), and
exact request key. It is local to the same browser and site origin.

Bounds are ten photos and 100 MiB per request, eight requests and 200 MiB in
the browser, seven days of readable lifetime, and a five-second operation
deadline. Expired entries are pruned on a subsequent write; this is not a
promise of physical deletion at the seven-day instant. Unrelated live drafts
are not evicted to make room. Quota, blocked/unavailable IndexedDB and deadline
failures are visible to the user and do not masquerade as durable storage.

Restoration matches every preparation to the immutable journal, verifies
length and SHA-256, preserves order and primary selection, and rechecks the
active actor and request after awaits. A partial set of reselected originals
is merged atomically into the same request's existing cache. It cannot
overwrite a recoverable ten-photo record with one photo after a transient
read failure. A conflicting preparation is rejected. Publication or confirmed
discard clears only that exact request's cache; clearing one profile cannot
clear another profile's draft.

The upload helper checks for required bytes before obtaining a timed upload
grant for an undispatched photo. An already dispatched upload is still
verification-only, including after a lost PUT response. Missing bytes do not
authorize another PUT or a duplicate service publication. Existing journal
and exact terminal receipt checks remain authoritative.

## Recovery interaction

Verified recovered photos appear in the pending form. If some original bytes
are unavailable, continuing an editable draft presents the previous and
current photo counts beside the normal publication action. The button says
`Avalda N fotoga` / `Save with N photos`. A confirmation names the reduced
selection before the new request starts. Selecting one replacement does not
silently discard the other nine. Cancelling that confirmation performs no
publication request. Text, currency and selected location retain their
existing restoration and clean-form behavior.

This does not recover bytes that disappeared before this version existed.
Previously uploaded data may still be verified through its existing request;
unuploaded local originals may need reselection. Local persistence is not
background publication: the page must remain open until the server confirms
the final result.

## Capacity diagnosis, without changing quota or cleanup authority

The installed preparation contract reserves up to 25 MiB SOURCE plus 4 MiB
WEB per new photo. Ten photos therefore need 290 MiB within the actor's
300 MiB unfinished-upload budget. The actor also has limits of three open
unexpired attempts and twenty attempts in twenty-four hours. Existing retained
objects can prevent a new ten-photo request even when the form looks empty.
An active identity switch does not create a new actor quota.

The client now distinguishes open-attempt, daily-attempt and retained-byte
limits from an unknown outcome. The screenshot's former combined message
does not establish which exact gate was reached.

The updater may perform one bounded, aggregate `BEGIN READ ONLY` / `ROLLBACK`
diagnostic through the already installed, pinned Supabase CLI. It verifies
the project, instance, release, three allowed actors and exact installed
function bodies. Results contain anonymous account ordinals and counts,
never actor IDs, names, titles, storage paths, tokens or file contents. The
authoritative reservation function must agree with the classification.
Contract mismatch, size bounds, missing CLI/session or unavailable output are
reported as unavailable, without blocking the application-only improvement.
Uncertain child-process termination or an undurable journal still stops the
updater under its existing process guard.

The query does not install SQL, alter limits, release a reservation or delete
objects. Existing completed published-SOURCE cleanup remains unchanged.
Cancelled/expired multipart cleanup is a separate task: an expired permit,
NoSuchUpload or a cancellation alone does not prove that an external write
cannot finish later. Any extension needs an explicit provider-finality
contract and actual diagnostic evidence; this change adds none.

## Public media work

New managed images pass through readiness, a current binding lookup, private
object retrieval and integrity verification, then a second binding lookup.
Older direct bucket URLs use a different read path. This extra work is a
verified architectural difference, not proof of the particular failing stage.

The new process-private byte cache is bounded to 32 MiB, 64 entries and a fixed
120-second expiry. Keys include the project, domain, public/owner audience,
object path, digest and length. It stores copies only after verification.
Every cache hit still requires fresh binding checks before and after the
read. Response cache policy remains private/no-store. A warm-cache test proves
two binding RPCs and zero Storage GETs, versus two binding RPCs and one Storage
GET on a cold request. It does not measure production acceleration.

Overlapping public readiness reads can share pending work, with eight-key and
128-waiter bounds. Completed success is never cached. One cancelled caller
does not cancel another caller's read. Actor and write readiness paths remain
independent. There are no automatic backend retries and no authorization or
publication-decision cache.

Service and listing cards request their primary image when within 250 pixels
of the viewport. The gallery loads its main image immediately. Failures show
an explicit retry action; retry keeps the original authorized URL and does
not navigate the enclosing card. The action is outside the card link or
enlarge-image button. Thumbnail failures show a stable numbered placeholder.
Reopening a viewer begins a fresh loading state. Initial service search,
filters, clearing a query and retry start immediately; only continued typing
uses the existing 250 ms debounce.

Finite `Server-Timing` fields distinguish readiness, binding, object download,
integrity, recheck and overall time. Server failure diagnostics include only
allowlisted stage/status/code fields, with bounded 4 KiB upstream parsing.
They contain no error messages, identifiers, private paths or credentials.
These diagnostics are intended to identify the next actual cold-read failure.

## Verification and remaining evidence

The package's `proof/app/gates.json` and TAP log enumerate the final required
tests and exact input hashes. Focused cases cover ten-photo success,
lost-response recovery without repeated PUT, restored byte verification,
partial-cache merging, quota failure, request/profile isolation, reduced-photo
confirmation, warm-cache revocation, abort isolation, bounded diagnostics,
manual image retry, observers and immediate initial search. Shared listing
and horse upload regressions are included because the byte preflight helper
is shared.

Type checking, scoped lint, handoff generation and a fresh build are separate
gates. No dependency installation or lockfile change is included. Existing
unrelated legacy service-UI harness failures are not represented as a passing
repository-wide suite.

The native IndexedDB smoke fixture uses actual Blobs and document reload, but
could not run here: the Chromium wrapper's target executable is absent.
Node transaction-boundary and React harness tests do not substitute for that
browser proof. The blocker is recorded separately from required no-skip TAP.

Before calling this deployed and accepted, obtain the new Mac receipt, the
same commit's Ready / Production state, a real ten-photo publication, explicit
reduced-photo recovery, next-form cleanliness and public service/listing image
checks. The diagnostic may establish a still-retained reservation requiring
separate safe cleanup; a cache improvement cannot by itself resolve that.
