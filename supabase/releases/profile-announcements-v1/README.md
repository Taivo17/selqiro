# Profile announcements V1 release, V2 application surface

This release implements the agreed profile announcements with text and optional
photos. The profile introduction remains plain text. No product showcase or V1
following data is adopted. A future News view can union the active identity with
its followed identities and reuse the public announcement projection; this
release does not create self-follow rows or implement a separate News feed.

## Authority and data

`profile_announcements_private` contains posts, immutable photo reservations and
cleanup-batch tombstones. All tables have RLS enabled and no API table/column
privileges. Owner RPCs bind the authenticated account and expected active
identity, then reuse the already accepted canonical owner helper. Business
membership alone is insufficient; the actor must remain the canonical owner.

Posts use client request UUIDs and revision compare-and-set. Existing matching
request revisions can be read/reconciled; no caller should blindly repeat an
unknown write. Explicit removal is terminal. First publication time is set once
by the database and survives editing, returning to draft and republishing.
Owner pages order by update time; public pages order by first publication time,
with UUID tie breakers and bounded keyset pagination. Both limits are at most 10.

The public projection contains only post/identity IDs, text, publication/update
times and verified photo dimensions/IDs. It excludes account IDs, private
revisions, object paths, drafts and removed posts. Public media applies the same
canonical account/identity/business/profile and bilateral-block checks. Browser
public reads derive the viewer from `auth.uid()`; the service-only media binding
accepts a viewer already authenticated by the application server.

## Photos

The existing real private bucket `listing-publication-private` is reused. Its
configuration must remain private, 25 MiB with exactly the previously accepted
`application/octet-stream` and `image/webp` MIME types. This release creates no
provider bucket or setting. New paths are strictly
`announcements-v1/<identity UUID>/<asset UUID>.webp`.

The new restrictive Storage policy denies anonymous/authenticated browser
access to that namespace independently of other permissive policies. The
existing authorized listing SOURCE multipart namespace remains unchanged.

An authenticated reservation binds a saved post/revision to the asset ID,
prepared-source hash and size (at most 2 MiB). The server canonicalizes the input
using the existing native sanitizer. A service-only prepare call records the
immutable Web hash, bytes and dimensions and grants exactly one write dispatch.
Repeating prepare never grants another dispatch. Only an independently verified
exact-byte readback may finish the photo. The canonical Web limit is 4 MiB and
2048 pixels per edge; only ready photos can be attached. A post has at most 10
ordered photos. Outstanding reservations are bounded to 20 per post and 200 unattached pending assets per
account, in addition to the public attachment limit. Attached historical photos
do not consume the per-account pending budget.

## Physical cleanup

Removing a photo from a post or deleting a post starts 24 hours of grace. A hard
owner/identity deletion may cascade post text, but a before-delete trigger marks
the independent asset ledger as detached. Immutable Storage keys never cascade
away. Abandoned unattached reservations also become eligible after 24 hours.

Cleanup is opportunistic on later bounded application requests; this release
does not install a scheduler. One claim examines at most 20 aged candidates and
claims at most 2. It also waits at least 10 minutes after the persisted 2 minute write
deadline. Retirement is permanent, so a late callback cannot attach or redispatch
an asset that has entered cleanup. Final deletion is recorded only after the
server independently confirms exact-key Storage absence. Assets and nonempty
claim identities remain tombstones rather than being recreated. Empty maintenance
creates no permanent batch row; an id that has never issued objects may later
claim its first batch.

Attached draft or published photos are **never** cleanup candidates merely
because an account is temporarily unavailable, a profile is hidden, a block is
created or ownership changes. Those situations restrict reading/writing and
preserve the content.

## Guarded installation

- `baseline-query.sql` incorporates the accepted following after-state hashes,
  thereby pinning the shared owner/account/profile/block relations and helper
  definitions. It additionally checks the real private bucket row and the two
  accepted SOURCE Storage policy definitions and relation ownership/RLS.
- `new-catalog-query.sql` captures the exact new schema, tables, constraints,
  indexes, trigger definition, function bodies/ACLs, effective API privileges
  and new namespace policy.
- Preflight is read-only. Before installation, all new objects and the immutable
  Storage namespace must be absent. Unknown/partial/drifted state is rejected.
- Apply holds a bounded transaction, creates the complete new surface and
  verifies its exact after-state before commit. No old released SQL is modified.
- An apply response alone is insufficient: `verify.sql` performs independent
  readback. A lost acknowledgement permits readback, not another blind apply.

The installer receipt has exactly the 10 keys declared in `expected-contract.json`.
The generation script is deterministic; it does not contact a hosted service.

## Verification

Run `node tests/profile-announcements-v1/sql/native.mjs` using the existing
isolated PostgreSQL 17.6 fixture runtime (override
`PROFILE_ANNOUNCEMENTS_PG_RUNTIME` if needed). The fixture reconstructs the
accepted following metadata, adds a clearly synthetic provider surface, applies
the actual guarded release under a non-superuser `postgres`, and runs ownership,
block, CAS/concurrency, publication, media, cleanup and guard-drift checks.

`tests/profile-announcements-v1/sql/proof.json` records 40 passed groups. The
Storage fixture uses the exact accepted policy expressions but a deliberately
controllable SOURCE gate; it is not a hosted Storage integration test. Live
installation and application acceptance are established separately by the
installer's independent receipt and subsequent user tests.
