# Profile announcements

The active identity can create, save, publish, edit and remove real text/photo
announcements from My Area. Public profiles show the real public projection
after the text-only introduction. Empty public profiles show no sample posts.

## Ownership and writes

One editor owns a stable announcement ID and an identity lease. A native file
picker may return while account focus revalidation is pending; its local files
wait for the same owner to become ready. Explicit identity/account changes revoke
the lease and prevent late preparations, requests and receipts from updating
another profile.

The first save creates a private draft revision before photo transfer. Existing
published records keep their revision until a final text/gallery save. Every
save uses compare-and-swap revisions. An uncertain save allows only an explicit
owner read to reconcile the attempted revision; the client never replays it.
If the saved revision differs, editing stays locked while the owner reviews
the saved text and explicitly chooses the saved version or their local changes.
An uncertain photo allows verification or explicit removal from local selection.
Removing it does not claim remote rollback or delete storage. A replacement
selection receives a new asset ID. Only ready selected assets enter a final save.

Public and owner lists replace bounded pages. Direct public-profile reads use
the existing viewer visibility scope. Private draft photos require the captured
owner bearer and use temporary blob URLs. Public cards use the server's
eligibility-checked media route, with small card/thumbnail variants.
An owner-photo preview read failure shows an explicit retry control. Aborted
or superseded owner reads cannot display an error or attach a stale blob URL.

## Future News

The public announcement card is reusable by News. The accepted product rule for
that later increment is the active profile's own published content plus content
from followed profiles, deduplicated by content ID. No self-follow is created;
other identities belonging to the account are not implicitly included. Drafts
and private data stay outside the feed. This increment does not implement News.

## Presentation refinement, 12 December 2026

Public cards use the shared gallery's optional thumbnails layout, including
a single photo. Each thumbnail opens the existing native dialog at that image;
card/full-size images do not load in the collapsed announcement. Other offer
galleries keep their default hero layout. Announcement colours and
mutually exclusive primary/secondary button palettes come from the shared
`announcementTheme` helper. Save/publication sessions are unchanged.

## Readability refinement, 13 December 2026

Announcements use warm rose surfaces, borders and controls from the same shared
theme, separating Fresh information from blue jobs. Destructive controls keep
their independent status colour.

Long public text starts with a deterministic prefix of at most 350 Unicode code
points and five explicit lines, preferably ending at a word boundary. Short
text remains complete. The per-card “Show full text” / “Show less” button
controls the paragraph with `aria-expanded` and a unique `aria-controls` target.
Expanding reveals the original text, including its line breaks, without a new
request or mutation. Photos remain directly below the text and control.

## My Area mobile rows, 20 December 2026

Owner-list cards place the text and metadata above the edit/delete controls
below the small-screen breakpoint. The text receives the card's full inner
width; buttons can wrap within their own action group. Wider views retain
the text-left/actions-right arrangement. The two-line preview, ownership,
editing and deletion behaviour are unchanged. This corrects the old flex row,
where the action group could squeeze the zero-basis text column almost away.
