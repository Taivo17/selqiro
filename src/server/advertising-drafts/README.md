# Private server advertising drafts

This module stores one private draft for the authenticated account and its
active identity. It does not publish advertisements, sell a period, debit Energy,
run AI moderation, call Google Web Risk or rotate public advertisements.

## HTTP and ownership

`POST /api/v2/advertising-drafts/[action]` supports `owner-read`, `save`, `upload`,
`verify-photo` and `owner-photo`. Requests bind the expected user and identity,
require the exact application Origin/Host and a captured bearer, and have bounded
bodies plus a 55-second total deadline. Responses are private and `no-store`.

Auth's `/auth/v1/user` independently verifies the bearer. Only its returned user
id is passed to the closed service RPC set. All nine database entrypoints require
the service role. The seven owner entrypoints recheck account availability,
current active identity and ownership through the retained
`profile_location_private.lock_owner` function. The two cleanup entrypoints use
bounded service-only claims and exclude every currently attached draft image.
The private schema, its four RLS tables and all helper functions deny direct API
access. Anonymous and authenticated browser roles cannot call the RPCs.

## Revision and failure behavior

An explicit save compares the expected revision and writes the next revision in
one database transaction. Deleting a draft writes a tombstone; a delayed older
tab cannot recreate it. Each successful command leaves an opaque hash in an
operation ledger, preventing reuse of a former revision after a delete/new cycle.
An exact retry of the current committed command is `replayed`; an old command
after another save is a conflict, not a restored old draft.

The server never blindly retries writes. Missing or malformed acknowledgements
remain `outcome_unknown`. The browser can read the same account/identity and
compare its exact next revision and content. Unconfirmed edits remain in the
editor. Importing the previous browser-only draft is an explicit client action;
this server module never reads, deletes or automatically replaces IndexedDB data.

## Local targeting

Version 2 and 3 creative fields retain unfinished text, the chosen display page,
country/local scope and a 10, 25 or 50 km radius. A supplied local center must be
an existing immutable `discovery_private.centers` city/locality in the selected
country. SQL copies its trusted location snapshot. The browser sends no latitude
or longitude. A missing center remains an incomplete private draft; it does not
silently become a countrywide or purchasable advertisement.

## Prepared-image banner presentation

Version 3 adds an explicit `presentation` beside the unchanged nine text
fields: `card|banner` plus independent desktop/mobile contain-or-cover fits.
The strict shared entity parser checks exact keys, integers and bounds; it does
not clamp malformed persisted values. Old V2 server drafts remain accepted.
V1 browser imports and V2 reads restore the previous card appearance; new
drafts start with a whole-image banner.

The presentation stays in the same byte-exact creative string used by existing
content revisions, acknowledgements and command hashes. Fit changes do not
change photo ownership, upload identities or public visibility. The incremental
`advertising-banner-v1` release replaces only the private `valid_fields(text)`
validator under catalog guards. Existing tables, RPC signatures, Storage rules,
asset lifecycle and the historical `advertising-drafts-v1` release are unchanged.

## Optional phone image

One main image remains required for submission. A draft can additionally attach
one phone image from the same account, active identity and draft. Both card and
banner formats retain the optional role; switching formats does not drop an
asset. The phone preview uses the main image when the optional image is absent.
Banner frames remain desktop 5:1 and phone 2:1, with the existing independent
presentation fits.

Saved draft JSON adds `mobilePhoto` only when a phone asset is attached, so old
one-image records keep their exact shape. New save commands send
`mobilePhotoId: <UUID>|null`; explicit null removes the optional role. A legacy
command which omits `mobilePhotoId` retains an existing phone reference instead
of silently removing it. Deleting the draft removes both roles. A non-null
phone reference requires a different, non-null main reference.

The incremental `advertising-mobile-image-v1` database release adds one nullable
column, its role constraint and reference index, and eleven bounded function
replacements. Apply that guarded release before deploying clients which send
the new field. All existing RPC signatures, API permissions, immutable Storage
keys and private upload limits are retained. Historical release files stay
unchanged.

Owner and administrator image reads accept either exact attached asset and
recheck the same draft/review version after reading the bytes. Save locks both
old and new role selections in deterministic asset order, and cleanup protects
both attached references. The review snapshot includes a phone descriptor only
when present, preserving legacy single-image review hashes. Changing either
asset makes the previous review and any pending AI result stale. Current save
acknowledgements verify both requested IDs; unknown writes remain readback-only.

## Private image lifecycle

The existing private bucket `listing-publication-private` is reused only under
`advertising-drafts-v1/<identity UUID>/<photo UUID>.webp`. A restrictive Storage
policy blocks direct browser reads and writes in that namespace without changing
old listing or announcement namespaces.

One prepared JPG/PNG/WebP input is at most 2 MiB. The existing isolated native
worker strips metadata and orients/canonicalizes it to WebP, at most 2048 pixels
per edge and 4 MiB. The worker receives no application credentials. The new route
is included in Next.js tracing for the worker and Sharp.

An asset reservation binds owner, draft, source hash, metadata and base revision.
SQL grants one immutable Storage write authorization. Upload success requires a
separate byte-length/hash readback and ready confirmation. An uncertain write is
reconciled by reading; the same key is never overwritten. `verify-photo` also
checks the expected source hash. Saving attaches only a ready asset belonging to
the same account, identity and draft. Owner preview checks the current draft
revision and media binding both before and after the private byte read.

Successful explicit saves/uploads/verifications offer a bounded cleanup pass.
SQL retires and claims at most two detached/abandoned objects after a 24-hour
grace period and after write leases expire. Current draft references are excluded.
The durable key ledger survives account/identity deletion; unknown deletion
acknowledgements require an independent absence read. Claims can be recovered
after five minutes. Cleanup is opportunistic: there is no idle-period cron
guarantee in this stage. Owner reads and image previews do not schedule cleanup.

## Verification

Run the real TypeScript protocol, service, HTTP and native image worker tests:

```sh
node --test tests/advertising-server/protocol.test.cjs tests/advertising-server/server.test.cjs
```

The separate `tests/advertising-server/sql/` harness runs the guarded release and
ownership, CAS, targeting, media and cleanup checks in disposable PostgreSQL.
Production database installation and the corresponding Vercel deployment are
separate evidence, produced by the sealed Mac installation package and then
confirmed against its exact commit.
