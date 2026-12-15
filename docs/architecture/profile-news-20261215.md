# Active-profile News — first release, 15 December 2026

## Product contract

The first News reader combines the active profile's own public ordinary listings,
horse offers and announcements with the same public content from profiles it
currently follows. A profile does not follow itself. Another profile belonging to
the same account is not silently included. Services and jobs remain outside this
first release, as scoped by `followed-news-plan-20261124.md`.

The grouped presentation follows `followed-news-grouping-20261124.md`: one block
per publishing profile in a fixed seven-day period, up to four offer previews,
and an independent newest announcement. Offers cannot push the announcement out
of its own slot. A publisher's complete offers or announcements open as a typed,
paginated collection in that exact view and period. The active-profile extension
comes from `profile-announcements-and-own-news-20261212.md`.

New data is admitted by an explicit refresh. Newly committed publications do not
reorder an already open view. The public source content is re-read when a page is
requested, so edits, removals, visibility changes and permission changes still
take effect. This is a fixed publication cohort, not a stored copy of old text,
photos or access rights.

## Publication ledger and closed commit frontier

`profile_news_private.events` contains one reference per `(kind, content_id)`:
canonical publishing identity, canonical owner at capture, first-publication time
and the top-level PostgreSQL transaction identifier. It contains no card text,
private media key or user authentication material. An UPDATE guard makes the
reference immutable. Canonical item deletion retains the reference for ordering;
identity/account deletion can remove references through their parent foreign keys.

| Source | First-publication time | Capture boundary |
| --- | --- | --- |
| Ordinary listing | Canonical `created_at` | Active canonical row insertion/publication transaction |
| Horse offer | Original `published_at` | First published canonical row in the publication transaction |
| Announcement | Original `first_published_at` | First published post transaction |

Canonical insertion can precede its final publication receipt inside the same
transaction. The trigger records the reference at insertion; it does not call a
finality predicate before that receipt exists. Live reads still call the retained
canonical eligibility/finality rules. The event and final receipt commit together
in the existing publication transaction. Edits, renewal, pause/reactivation and
announcement re-publication use the original event, not a new event or new date.

The backfill admits only canonical rows with an established publication history.
It preserves source timestamps, including paused/closed/removed history whose
immutable anchor may be needed. It excludes never-published drafts and legacy
listings without a canonical identity. It neither migrates old photos nor guesses
owners from image URLs. Replaying the backfill changes neither existing reference
nor transaction identifier.

A private view stores `pg_current_snapshot()` and filters references with
`pg_visible_in_snapshot(publication_xid, publication_snapshot)`. Captured event
identifiers come from `pg_current_xact_id()`, which returns the top-level `xid8`
even when publication runs inside a savepoint. A transaction that started before
the view and commits after it therefore stays out of that view. No exported
snapshot transaction or database session is held open across HTTP requests.

PostgreSQL documents these semantics in [Transaction ID and Snapshot Information
Functions](https://www.postgresql.org/docs/17/functions-info.html#FUNCTIONS-PG-SNAPSHOT).
The implementation uses a top-level ID because that documentation explicitly
excludes subtransaction IDs from `pg_visible_in_snapshot`'s guarantee.

## Stable periods, groups and cursors

A new view captures the commit snapshot and then its root time boundary. Period
zero is `[rootEnd - 168 hours, rootEnd)`. All older periods derive from the same
root boundary and commit snapshot, so opening the previous period later cannot
create a time gap or overlap. `anchorSnapshot` creates a period token from a
validated existing token, retaining its original expiry. It does not extend the
session or capture a new cohort.

A profile's group anchor is the newest immutable event in that period and commit
snapshot. Later removal of that newest item does not lower the anchor. Only live
eligible items are returned; an empty group disappears. A remaining announcement
or offer can replace a removed preview from the same closed cohort. The group
cursor orders by anchor descending and publishing identity ascending, so an
already seen group does not reappear after its newest item is removed.

Publisher collection cursors order by first-publication time descending, then
kind and canonical content ID ascending. They are bound to view, mode, publisher
and collection type. A listings cursor cannot be reused for announcements, a
different publisher or a different snapshot. The encoded cursor is a validated
seek position, not authorization. Every read independently validates its actor
and view ownership.

## Current authorization and public projection

The four browser RPCs accept authenticated user JWTs only. Service-role and anon
calls are refused. The request names both expected user and active identity;
`profiles.active_identity_id`, private/business canonical ownership, active
business membership and account availability must agree. Personal feed reads do
not use a server service-role client.

The author cohort is the active identity plus current true follow pairs with the
same stored follower and target owners. Current canonical ownership is checked
again. Ownership transfer does not let a new business owner adopt an old owner's
follow edges or old publication references. Follow changes advance a private
scope revision and invalidate existing view tokens.

The set-wise author gate preserves the pinned `public_owner` and
`account_is_available` truth tables: active identity, current owner, active
positive account revision, nondeleted/nonbanned auth account, public profile,
bilateral user blocks and current provider hiding. A linkable profile additionally
requires a nonblank slug. Actor and author ownership rules are distinct: a public
business author need not grant the viewer business membership.

Individual cards retain `discovery_private.eligible` and `discovery_private.card`
for ordinary/horse content, including expiry, current horse publication finality,
permanent removal, owner visibility and block checks. Announcement reads retain
the exact public post/asset contract: one missing, unready, detached-from-this-post
or wrong-owner asset suppresses the entire post. Private asset paths are never
included in the News DTO. Existing public media endpoints continue to enforce
media availability.

The RPC response is the original database wire. The shared TypeScript parser
validates its actor, view, publisher, item types and limits and normalizes existing
marketplace cards once on the client. The server validates that wire and returns
the original wire, rather than serializing already normalized cards into a second
parser pass.

## API and server work

| RPC | Purpose |
| --- | --- |
| `start_my_profile_news_v1(user, identity, period, anchor_view)` | Create initial or anchored-period view and first group page |
| `get_my_profile_news_v1(user, identity, view, cursor)` | Continue the fixed group view |
| `get_my_profile_news_author_v1(user, identity, view, author, group, cursor)` | Continue one typed publisher collection |
| `check_my_profile_news_v1(user, identity, view)` | Check for newly eligible publication events without replacing the view |

The application exposes these through `POST /api/v2/news` with modes `groups`,
`publisher` and `refresh-check`. The server uses a captured user bearer token,
same-origin request checks, bounded requests and private no-store responses.
Snapshot/context errors require a fresh view; they do not fall back to a public
or broader feed.

The group page is 10 profiles, publisher page 24 items, offers preview 4 and
announcement preview 1. These are response page sizes, not content caps. Views
expire after 30 minutes. At most 32 recent view tokens are kept per account; this
bounds disposable view metadata without limiting publication history.

The author index is `(identity_id, owner_user_id, first_published_at DESC, kind,
content_id)`. Each group page uses one indexed latest-event seek per allowed
identity, then sorts immutable anchors and evaluates live item eligibility in
that order until 11 eligible groups are found. Only the first 10 are projected.
An ineligible group is skipped without an arbitrary content scan cutoff. Publisher
collections use that same index and keyset seek.

This is **O(number of followed profiles)** fan-in plus anchor sorting. It does
not fetch all follows into the browser or persist all author groups when opening
a view. Visibility filtering can inspect additional historical references, and
`hasOlder` may inspect older ineligible history. There is no constant-work or
unlimited-concurrency claim. The outer request/database execution budgets remain
the bound when a particular follow graph or history is too large. Production
load measurements remain necessary before making a broader capacity claim.

## Validation and release boundary

`tests/profile-news-v1/native.mjs` runs a native PostgreSQL 17.6 fixture using
synthetic accounts and non-superuser installation authority. It tests backfill
before installation, first-publication ordering, prolific author grouping,
independent announcement previews, scoped keysets, current ownership, bilateral
blocks, hidden/deleted/unavailable accounts, expiry, horse finality/removal,
announcement asset lineage, view expiry, adjacent periods, and a real second
connection committing publication from inside a savepoint after snapshot capture.

The fixture imports retained production reader definitions. Price tuple
validation, full horse publication state-machine finality, search-document
construction and removal receipt storage are explicit retained-subsystem
witnesses; those subsystems are not reimplemented or requalified by this reader
test. The fixture toggles their answers to test that News honors them.

The synthetic fan-in case contains 1,200 followed authors. Initial evaluation of
all authors' expensive eligibility before ordering took about 5.7 seconds. The
ordered anchor iterator and set-wise author gate reduced measured first pages to
roughly 0.2–0.4 seconds in the same native fixture. The committed
`native-proof.json` records the final exact run, module hashes and an index-only
seek plan. These are local fixture observations, not a hosted performance SLA.

The guarded release pins accepted source functions and relevant source columns,
verifies absence or exact installation of the new private inventory, installs
once, and checks its final catalog separately. The user-run Mac release performs
that database sequence before publishing the exact application candidate. Local
fixture success does not claim that hosted SQL or Production has already changed.
