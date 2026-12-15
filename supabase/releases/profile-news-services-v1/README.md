# Service publications in News

This incremental release adds published services to the accepted personal News
feed. Existing product/listing, horse-offer and announcement behavior is reused.
The application uses `profile-news-v2` and four new `_v2` RPCs. The installed v1
RPCs, reference ledger, tables, grants and capture triggers remain unchanged so
this database release can be installed before the new application.

## Publication and visibility

- A new immutable `service_events` ledger contains references, canonical owner,
  saved first publication time and publication transaction ID. It contains no
  copied descriptions or private media paths.
- Capture runs when the existing service command reaches `published`, after its
  final publication receipt and head exist. It requires the exact source,
  identity, command actor and current content receipt. Authorized business
  members can publish or edit; the ledger captures the canonical business owner
  independently from the member who acted. Editing, renewing, pausing and
  resuming keep the same event and ordering.
- A reference-only backfill uses saved `public.services.published_at` for valid
  managed published/archived services. It does not use creation/update/activity
  rollout/installation time. Never-published, receiptless legacy, removed,
  unconfirmed and timestamp-less services are omitted. Source content is never
  migrated or rewritten. Historical publication receipts identify the acting
  user, not the historical business owner. Therefore valid managed history is
  bound to the canonical owner at installation, using its original publication
  time. Once captured, that owner is immutable; later ownership transfer or
  re-follow cannot adopt the earlier event.
- Reads use the canonical Discovery service visibility and card projection,
  current publication finality, account/identity owner, blocks, provider hiding,
  expiry and removal receipt. A change in live visibility takes effect on saved
  News views too. Removing a publishing member or deactivating that member's
  account does not remove a service that is still public under the business's
  active canonical owner.
- News service cards keep canonical price and media fields while limiting the
  description to 280 characters and the gallery to its first public image. The
  existing service detail remains the source of the full description/gallery.

## Version and pagination boundary

The private `events_v2` view unions the accepted v1 ledger with service events.
New `views_v2` and `read_view_v2` bind view tokens to the v2 API. A v1 snapshot is
not a v2 snapshot, and v2 cursors carry their own version. Both API generations
can coexist without producing empty unsupported groups for old clients.

Each author group has four product/horse previews, four service previews and
one announcement preview, with separate continuation flags. A service-only
group is valid. Collection pages contain up to 24 items; author pages contain
up to 10 groups. The accepted 168-hour windows, snapshot frontier, captured
first-publication order, active profile/follow scope and 30-minute view expiry
are retained. Services have a dedicated `services` collection; jobs are outside
this release.

## Guarded installation

`preflight.sql`, `apply.sql` and `verify.sql` preserve the accepted generic
`selqiro-profile-news-release-v1` receipt protocol. Distinct catalog hashes and
the package manifest identify this release. `build_release.py` seals the source
and generated envelopes. `cli-pin.json` is byte-identical to the accepted
owner-content-removal CLI pin.

The metadata gate checks:

- the full accepted v1 News schema/function/table/ACL/trigger surface;
- 20 accepted dependencies, including the service final writer, immutable
  receipt guard, activity/finality/card/account visibility functions;
- 103 required source-column types and three accepted publication/activity
  triggers;
- the exact additive service/v2 surface, including the union view definition,
  private privileges, row-security state and public RPC privileges.

Apply takes the publication source locks, checks the exact before state, makes
one additive transaction, checks the exact after state and commits. An injected
final catalog mismatch is proven to roll back the transaction. An already
installed state is handled by the installer as a verified no-op; a direct
second apply refuses the changed baseline. No hosted database writes were made
by the repository validation.

## Local verification

Run with the available native PostgreSQL runtime:

```sh
PROFILE_NEWS_PG_RUNTIME=/path/to/runtime/node_modules node tests/profile-news-services-v1/native.mjs
PROFILE_NEWS_PG_RUNTIME=/path/to/runtime/node_modules node tests/profile-news-services-v1/release.mjs
```

The fixture executes accepted canonical service finality, visibility, activity,
card and removal predicates in native PostgreSQL 17.6. Shared publication
writer/Storage boundaries are retained dependencies; its final receipt/head/
command transition is constructed with synthetic local rows. The accepted
writer definition and immutable guards are pinned independently. The suite does
not claim a hosted publication, Storage transfer or end-to-end writer run.
