# News jobs and publisher avatars — 2026-12-16

## Problem and result

The accepted services release `6fa50f8` includes products, services and profile
announcements in News. It does not include jobs. The shared News publisher
projection also reads the old inline avatar field, so a current managed profile
image can appear in the site header while News shows an initial or an older logo.

This change adds jobs to the same active-profile/followed-profile feed and uses
the canonical profile-media avatar resolver for every News publisher response.
The user has authorized saving the implementation to GitHub. Hosted installation
continues through the guarded Mac package; a successful work-branch preview is
not Production acceptance.

## Publisher image source

`profile_news_private.publisher(uuid)` delegates the avatar to
`profile_media_private.slot_url(identity_id,'avatar')`. That existing resolver
chooses the active managed image, respects explicit removal, and handles its own
supported unmanaged legacy fallback. News does not add another fallback that
could revive a removed or replaced legacy image.

The shared response supplies both publisher-group and announcement-author
avatars. A subsequent read of the same snapshot can show the new current image
without changing membership or publication ordering. No additional per-author
client query is introduced. Existing profile-media change events invalidate and
reread the active News state. No source image, Storage object or owner profile is
modified by this release.

## Job publication and visibility

The database adds a reference-only immutable job event ledger. Its capture runs
after a completed canonical job `publish` request and verifies the request,
result, revision, identity, status and saved publication time against the source.
The event stores the canonical business/personal owner separately from an
authorized member who performed publication. Accepted job writer definitions and
visibility dependencies are pinned by the release gate.

Existing valid publication receipts are backfilled with their original
`published_at`. Installation time, edits, renewal and status changes never
substitute for the first publication date. Historical receipts do not record a
historical business owner, so valid history is bound once to the canonical owner
at installation. That event owner is immutable thereafter; later transfer or
re-following cannot adopt old events.

Reads apply current canonical account, job-publicity and viewer visibility rules,
News author/hide controls, permanent removal checks and the captured source
identity/owner/publication binding. Paused, closed, expired and removed jobs are
hidden even on existing snapshots. Remote and hybrid jobs are included using the
canonical public predicate, without the Discovery default locality filter.

The complete release, dependency basis and verification boundaries are described
in `supabase/releases/profile-news-jobs-v1/README.md`.

## Contract and presentation

The application selects `profile-news-v3` and the four `_v3` read RPCs. Existing
v1/v2 readers and response shapes remain installed. Only their shared publisher
helper intentionally gains the canonical avatar projection.

Each group supports up to four listing previews, four service previews, four job
previews and one announcement. A group containing only jobs is valid. Each kind
has an independent continuation flag. Publisher pages remain bounded to ten
groups; the job collection returns up to 24 items plus a typed continuation
cursor. The shared 1 MiB transport bound remains in force.

Job payloads use the existing `PublicJob` parser, UUID, money and content contract.
Only the preview description is reduced to 280 Unicode characters. SQL trims the
same surrounding whitespace as JavaScript so a truncation on a newline, tab or
non-breaking space still validates. The saved source and full job detail remain
unchanged.

The blue section uses the existing job theme and shared offer-strip CSS. Cards
show the employment/task type, title, location, workplace mode, short description
and canonical salary text. At mobile widths they retain the same non-shrinking
width for one, two or four cards. On desktop they use the existing four-column
grid. Listing, service and announcement colors are retained.

## Return navigation

News return metadata moves to version 3 and accepts jobs collections, UUID job
detail URLs and job anchors. It binds the viewer and active profile, publisher,
snapshot, period, page cursor and scrolling position. It stores navigation
metadata only, never job content. Old versioned metadata and cross-kind paths are
refused.

`JobReturnBackLink` uses the validated current job context. A job opened from News
offers “Tagasi uudistesse”; direct entry retains the jobs destination. Returning
re-fetches the same bounded News view and restores its vertical and horizontal
position. Job removal does not destroy this return destination.

## Verification and release

`tests/news/jobs-integration-proof.json` records the fixed application test scope,
build, hydrated browser checks, emitted production CSS checks, native PostgreSQL
tests and installer adapter checks. These are local synthetic-data observations.
They do not claim a hosted database, real account, upload or phone keyboard test.

The package builder in `scripts/releases/news_jobs/` reuses the 18 accepted release
runtime files byte-for-byte. It binds the exact sole-parent candidate based on
`6fa50f80dd0f6ecb6221c08d3cc081eca3c189fc`, the application test count and all SQL
hashes. The installed before-catalog includes the full accepted News surface plus
the expanded job/profile-media dependency scope. The intended after hash is
`2586765eed875e9b332ce539620abe3aa071f44a776176d7bb1275483174fb2b`.

On the user's Mac, the package verifies the source and build, performs one guarded
SQL apply, verifies the committed catalog through a separate read-only request,
then pushes only the exact candidate to main. The unique Downloads report and
same-commit Ready/Production deployment are the next acceptance evidence.
