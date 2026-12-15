# Published services in News — 15 December 2026

## Product behavior

News now combines public ordinary listings, horse offers, services and profile
announcements from the active profile and profiles it follows. This extends the
first release in `profile-news-20261215.md`. A different profile on the same
account is still not silently added to the followed-author set.

Each publisher has independent listings and services sections with up to four
previews per section. The newest announcement retains its own slot. Listings use
the existing amber theme, services the shared teal theme, and announcements the
shared rose theme. The publisher frame remains neutral. Mobile listing and service
previews share the same non-shrinking horizontal strip, including keyboard reveal;
the desktop grid remains four columns.

The services collection opens all matching public services in the current fixed
period, paginated in groups of 24. A service card opens the canonical
`/v2/service/[id]` page. Returning to News restores its saved snapshot, collection,
page and card anchor when that view is still valid. Service discovery and public
profile return paths remain available for visits that did not start in News.

## Publication time and rollout

The service's saved `published_at` is its first publication time. It is not the
activity start/renewal time or the release installation time. The publication
capture runs at the completed managed service publication boundary and stores
one immutable reference per service. Edits, renewals and reactivation cannot move
the reference or create another News item.

The incremental backfill adds already published managed services with a valid
original publication timestamp and final publication receipt. It does not publish
drafts or manufacture a first-publication time for legacy rows. Consequently an
older service appears in its original seven-day period, reachable with the older
period controls. The first page covers the current fixed 168-hour period.

Service events store canonical identifiers, owner/identity, first-publication time
and a transaction frontier reference; they do not store copies of text or photos.
The live service reader retains canonical finality, current activity/expiry,
account availability, owner/profile visibility, bilateral blocks, provider hiding
and permanent removal checks. A service that is no longer public cannot survive
in News merely because an event exists.

A permitted business member may publish or edit a service. The command's acting
member is validated against its final receipt; the News reference independently
records the canonical business owner. A legitimate member edit or later removal
of that member does not hide the business's otherwise public service. After a
reference has been captured, ownership transfer invalidates it. Historical service
receipts contain the actor but no historical business-owner snapshot, so the
initial backfill binds currently public managed history to the canonical owner at
installation; it does not claim to reconstruct earlier ownership.

## Separate versioned reader

The existing v1 publication ledger, RPCs and views remain unchanged. The services
extension uses a separate private service ledger, a union view over the existing
and new events, and versioned private view state. This lets SQL be installed
before the new app without returning service-only empty groups to old clients.
View tokens and cursors cannot cross reader versions.

| Application mode | Authenticated RPC |
| --- | --- |
| Initial or older-period groups | `start_my_profile_news_v2` |
| Continue publisher groups | `get_my_profile_news_v2` |
| Publisher listings, services or announcements | `get_my_profile_news_author_v2` |
| Check newly published content | `check_my_profile_news_v2` |

The endpoint stays `POST /api/v2/news`. The wire contract is `profile-news-v2`;
every group includes `services` and `hasMoreServices` as well as the existing
listing/announcement fields. A service-only publisher is valid. Both the server
and client validate the original database wire, and the server forwards that wire
without serializing already normalized service cards.

Service cards reuse the canonical public service schema and price formatter.
Their identity must match the group/collection publisher. The compact projection
keeps only the first public image and at most 280 description characters. It
contains no private source or owner-media path. The server and client share a
1 MiB response limit: a valid ten-publisher mixed response with multilingual text
and long legacy public image names exceeded the former 512 KiB limit. Oversized
replies are still refused, with and without a Content-Length header. Full details
and remaining photos are read by the service detail page. Client return metadata
moves to version 2 so old sessions start a
fresh reader view instead of resuming incompatible snapshots.

## Verification and release

The minimized local result is `tests/news/services-integration-proof.json`:
92 application tests, 17 browser scenarios, production CSS geometry, build and
type checks, 14 native SQL behavior checks, 6 native release checks and 9 installer
adapter tests passed. The emitted CSS bytes remained identical in the final build
after the transport-size repair.

Focused Node tests cover the service wire, identity/content binding, service-only
and mixed groups, the four price modes, page sizes, service collection cursors,
stale actor/session handling and return navigation. Browser fixtures exercise the
real components, production CSS rules, mobile horizontal scrolling, saved views
and detail return with synthetic services. The existing header and announcement
disclosure checks stay in the installer test set.

Native SQL fixtures exercise the retained visibility predicates and new capture,
backfill, version isolation and reader behavior. Release checks pin the accepted
v1 inventory and current service dependencies, reject an unexpected baseline,
install the extension transactionally, and independently compare the resulting
catalog. These checks use synthetic data and do not claim a hosted installation.

The guarded package reuses the accepted installer runtime unchanged and binds the
exact c6655fe parent, candidate commit/tree, fixed application test files, route
outputs, CLI pin and SQL hashes. It performs at most one SQL apply attempt before
an independent readback; an uncertain result does not trigger a repeat write.
The exact app candidate is sent to main only after verified SQL installation.
The resulting Mac report and same-commit Production deployment are the hosted
acceptance evidence for this step.
