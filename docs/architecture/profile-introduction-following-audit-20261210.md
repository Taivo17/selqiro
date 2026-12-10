# Profile introduction and following: source audit, 10 December 2026

Status: source audit and scope for the next increment. Verified source baseline:
`972c021c26c332b3d08ba605c35f44ec1d139197` (accepted country-search clearing).
No live catalog, private application rows or production writes were accessed for this audit.
Historical SQL below establishes questions to verify, not the current production contract.

## Current increment

Use the existing saved `bio` for one optional, permanent public introduction; improve its
editor copy and remove fabricated announcements and inactive public-profile actions.
This is a code-only presentation increment. It does not add a table, SQL migration,
following write, announcement publisher or News feed. Existing profile/location/media
authority and persistence stay in their established contracts.

## Decisions and proposals

`docs/continuity/PRODUCT_WORK_QUEUE.md` identifies this sequence: introduction, following,
image announcements, then real News. The accepted product direction is optional persistent
introduction; separate image announcements, newest first with bounded older pages; News
from selected followed profiles; ordinary private and business participation; and 3–4
previews when one publisher adds many items, with an action to open that publisher's additions.
New publication, editing/extension and a separate announcement are distinct events.

`followed-news-plan-20261124.md` and `followed-news-grouping-20261124.md` remain design plans.
Four previews, a seven-day window, ten groups/page, 24 expanded items/page, snapshot/read-state
details and explicit “Näita uusi” refresh are implementation proposals, not installed or
individually approved defaults. Do not invent a new membership/identity-management product.

## Actual introduction read/write path

The current editor is not the standalone V1 client described in the November editor document:

- `src/features/profile-editor/components/ProfileEditorPage.tsx` uses
  `src/features/profile-editor-v2/model/useProfileEditorV2.ts` and `profileLocationSession.ts`.
- `src/features/profile-editor-v2/api/profileLocationClient.ts` reads
  `get_my_profile_editor_v3(uuid,uuid)` with the captured bearer and expected account/identity;
  saves go to `/api/v2/profile-location/save-v3` with expected revision and exact patch.
- `app/api/v2/profile-location/[action]/route.ts` delegates through
  `src/server/profile-location/handler.ts` to `addressService.ts`. The service authenticates
  the account, reads the current V3 snapshot, validates revision/text/location/address commands,
  and calls `save_my_profile_editor_v3(uuid,uuid,uuid,jsonb,jsonb,jsonb)`.
- `supabase/releases/business-address-point-v1/changes.sql` defines V3 delegation to V2;
  `supabase/releases/profile-location-v1/changes.sql` defines V2 and
  `profile_location_private.require_account(uuid)` / `lock_owner(uuid,uuid)`.
  These bind the active identity and available account; a private profile requires its owner,
  and a business editor requires canonical business owner plus active membership.
- V2 delegates seven-field text persistence to V1 in
  `supabase/repairs/20261120_profile_editor/apply.sql`; V1 is an internal layer here, not a
  reason to switch the active UI back to `profile-editor/api/profileEditorClient.ts`.
- `src/features/profile-editor/model/profileEditor.ts` validates optional `bio`, maximum
  2,000 Unicode code points, normalized line endings and exact permitted fields. Clearing
  saves an empty string, suppressing the older `profiles.bio` fallback instead of restoring it.

Public reading uses `src/entities/profile/api/getPublicProfileBySlug.ts` → `get_store_by_slug(text)`;
`src/features/public-profile/model/usePublicProfile.ts` binds results to slug and viewer visibility.
The SQL projection in `supabase/releases/account-public-profile-fence-v1/public-profile.sql`
uses canonical owner availability, active identity/business and bilateral blocks. Guarded media
or map readers returning unavailable also remove the profile. No owner editor state is needed
to display the public introduction; an empty introduction must not become fabricated content.

## Following and News are not implemented in V2

At the audited baseline, `src/features/public-profile/components/PublicProfilePage.tsx` has
a plain “Jälgi” button without a handler, a Quick Update placeholder and two hardcoded updates.
`components/v2/layout/V2Header.tsx` correctly has no News link. `app/feed/page.tsx` and
`app/store/[slug]/page.tsx` are retired redirects, not working legacy follow interfaces.

`src/entities/listing/api/legacyDiscoveryFeed.ts` survives as source: it reads all followed
identity IDs into the browser, then ordinary listings with `.in(...)`, `created_at` order and
offset paging. It is not the new server-bounded feed and does not provide owner announcements.

## Future follow contract

Keep identity-scoped follows, but bind every read/write to authenticated account, expected
active identity, target identity and current availability/access. The target's canonical account
is `identities.user_id` for private profiles or `business_accounts.owner_user_id` for businesses;
`identity_profiles.created_by_user_id` and public display fields are not ownership authority.
Preserve the existing no-self-follow rule against verified ownership; do not broaden business
membership permissions merely because the owner editor and provider menu use different checks.

Use an explicit desired state and verified response, with deliberate reconciliation after an
unknown write result. Do not replay a blind toggle. Account, active identity, target and
visibility changes must retire prior requests/results. `useViewerReadScope` is account/visibility
scoped, so it alone is insufficient for identity-scoped following. Existing patterns are in
`src/entities/identity/api/getActiveIdentity.ts`, `src/features/listing-conversation/model/useConversationActor.ts`
and `src/features/viewer-provider-controls/model/providerControlSession.ts`.

The July baseline `supabase/migrations/20260722173530_baseline_20260722.sql` contains a status
RPC trusting supplied follower identity, a toggle resolving owner through creator ID, and
direct follow INSERT policies checking account ID without identity ownership. Those source
definitions warrant verification; they are not a claim about live grants or exploitability.
The recent table-privilege repair and legacy retirement do not themselves repair follows:
their changes concern listing/image/block grants and messages/storage respectively.

## Narrow catalog needed before following implementation

Prepare one bounded, read-only catalog inventory; no SQL or diagnostic runner is included here.
Read metadata for the named objects only, with explicit object/definition byte limits and an
“unknown/overflow” outcome. Do not read tokens, environment secrets, Auth/profile/follow/block
rows, follower identities/counts or content. Do not expand into a whole-schema dump.

| Scope | Required catalog evidence |
| --- | --- |
| Schemas | Owner and ACL for `public`, `auth`, `account_lifecycle_private`, `provider_controls_private`, `profile_location_private`; inspect role inheritance/effective privileges only for involved roles. |
| Follow relation | `public.store_follows`: column types/nullability/defaults, owner, RLS/force-RLS, table/column grants, all policies/expressions/roles, constraints/FKs, indexes and directly attached triggers. |
| Baseline indexes | Verify definitions/validity of `store_follows_pkey`, `idx_store_follows_follower_id`, `idx_store_follows_store_owner_id`, `store_follows_follower_identity_id_idx`, `store_follows_store_identity_id_idx`, `store_follows_identity_unique`, `store_follows_identity_unique_idx`; do not assume both unique indexes are needed. |
| Baseline policies | Verify “Users can create own follows”, “Users can follow stores”, “Users can delete own follows”, “Users can unfollow stores”, “Users can view their own store follows”, plus any additional policy on this one table. |
| Follow entry points | Exact bodies/signatures of `public.get_identity_store_follow_status_v2(uuid,uuid)`, both `public.get_store_follow_state_identity(uuid)` and `(uuid,uuid)`, and `public.toggle_store_follow_identity(uuid)`. |
| Actor/public boundaries | `auth.uid()`, `public.get_my_identities()`, `public.get_my_active_identity_profile()`, `public.require_my_active_identity_v2()`, `public.set_my_active_identity_v2(uuid)`, `public.validate_profile_active_identity_v2()`, `public.get_store_by_slug(text)`. |
| Availability/ownership helpers | `account_lifecycle_private.account_is_available(uuid)`, `profile_location_private.require_account(uuid)`, `profile_location_private.lock_owner(uuid,uuid)`, `provider_controls_private.require_actor(uuid)`, `provider_controls_private.validate_target(text,text)`, `provider_controls_private.is_own_provider(uuid,uuid,uuid)`, `provider_controls_private.resolve_target(uuid,text,text)`, `provider_controls_private.lock_target(uuid,text,text)`. These are comparison/dependency evidence, not automatic permission to reuse owner-only helpers. |
| Structural dependencies | Metadata only for `public.profiles` (`id`, `active_identity_id`), `public.identities` (`id`, `type`, `user_id`, `business_account_id`, `status`), `public.identity_profiles` (`identity_id`, `created_by_user_id`, `slug`), `public.business_accounts` (`id`, `owner_user_id`, `status`), `public.business_members` (`business_account_id`, `user_id`, `status`), `public.user_blocks` (`blocker_id`, `blocked_id`), `account_lifecycle_private.account_states` (`account_user_id`, `state`, `revision`) and `auth.users` (`id`, `deleted_at`, `banned_until`, `created_at`). Include relevant keys/indexes/constraints; no row values. |

For each named function record identity arguments/result, owner, language, security-definer,
volatility, search path/configuration, definition hash/body and ACL/effective EXECUTE for
PUBLIC, `anon`, `authenticated`, `service_role` and any directly involved writer role.
Resolve only direct dependencies of these functions/policies; report unfamiliar or oversized
dependencies for separate review rather than recursively collecting arbitrary database objects.

## Next acceptance boundary

Introduction verification should cover saved multiline text, empty/cleared text and private/
business display through the real V3 path; existing suites include
`tests/business-address-point-v1/client-session.test.cjs` and `server.test.cjs`.
Following later needs tests for actor/identity/target
changes, canonical ownership, blocks/unavailable accounts, desired-state retries and uncertain
responses. Existing related suites: `tests/active-identity-type.test.cjs`,
`tests/provider-controls-client.test.cjs`, `tests/viewer-provider-controls-ui.test.cjs`,
`tests/provider-controls-legacy.test.cjs`, `tests/public-profile-offerings.test.cjs`.
Legacy feed tests do not establish V2 following acceptance.

Full News remains a later coherent feature: server-side followed-publisher selection, visibility
before page limits, stable typed cursors/first-publication time, real owner announcements and
the agreed publisher previews. A connected follow button alone does not complete News.
