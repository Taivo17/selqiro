# Remaining managed-photo backlog — 14 December 2026

## Known state

The summary repair is installed and separately observed; see
`photo-cleanup-summary-20261214.md`. The user's post-repair screenshot shows
`phase=attention`, `pending=3`, `blocked=1`, `needs_attention=0`. The 286 ms
worker pass completed with accepted authentication and two HTTP 200
`no_work` claims (SOURCE and terminal). It confirmed zero object removals.
This is a remaining queue state, not the earlier unavailable-summary error.

The queue has not been drained or relabelled. The observation does not identify
individual objects, their listing lineage or why each item is ineligible. A
`no_work` claim only means that the fixed claim found no eligible work at that
moment. It does not prove that the entire account has no remaining files.

## What the counters mean

The installed summary reads managed publication `attempts`, `objects`,
`cleanup` and multipart-session state, restricted to the authenticated actor
and active identity. It does not select old listings by expiry or parse their
image URLs.

`pending` counts object rows in pending, retry-wait or in-flight cleanup states,
plus deleted-marked rows that still lack the required full-deletion proof.
`blocked` counts `blocked_write_settlement` rows. These two categories are
disjoint in the summary, so the screenshot represents three pending object
rows and one separately blocked object row. They are not necessarily four
photos or four listings: SOURCE and WEB can be separate objects for one photo.
The blocked counter does not describe a blocked user account.

The shared account worker currently has two fixed capabilities: completed
published SOURCE cleanup, then completed objects of deleted ordinary listings.
Their SQL claims check lineage, proof, state, retry eligibility and leases.
The My Area model stops automatic continuation when a pass confirms no
progress; repeated polling is not a repair for an ineligible object.

Source references:

- `supabase/releases/photo-cleanup-summary-v1/changes.sql`
- `supabase/repairs/20261206_cleanup_claim_planning/01_claims.sql`
- `src/server/listing-publication/journey/completeAccountUpload.ts`
- `src/features/my-area/model/photoMaintenance.ts`

## Legacy content decision and next boundary

The user intends to delete old test listings and has not requested migration
of their image data. Their deletion remains a normal explicit My Area action.
The accepted legacy-deletion path preserves its own removal receipt and old
image references; it does not fabricate a managed upload attempt or guess a
Storage deletion path. Therefore deleting old listings cannot presently be
promised to clear these managed-object counters. See
`supabase/releases/owner-content-removal-v1/06-legacy.sql`.

This remaining maintenance issue is tracked separately from the agreed News
view. Before public launch, investigate the exact noneligible queue class with
a bounded, read-only view of the minimum necessary state and proof predicates.
Only then choose an existing supported completion path or prepare a narrow
repair with fresh validation. No exact-object read, queue mutation, repeated
claim pass, Storage action or automatic deletion was performed during the
15 December source recovery. No completion or physical quota release is
claimed for the remaining backlog.
