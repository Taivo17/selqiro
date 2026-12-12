# V1 following and the V2 boundary — 12 December 2026

Status: bounded source audit and removal of unused clients. The inspected installed
baseline is `1dacd60d804ad59947a2abb4ccc723617a03bd96`, tree
`a05568e846962d3d1e970433738017285cd1f577`. Source cleanup is a separate workbranch
change, not a production deployment or a database revocation. No production
application rows, follow relationships, credentials or private messages were read.

The user's requirement is to avoid leaving partially migrated V1 features in V2.
This audit covers following, the former followed-publisher feed, their navigation
and database dependencies. It does not certify every historical subsystem.

## The user's recollection is correct

At historical commit `d80f92e7c698dc13eca9a5d7afe7e1577e2fbfa0`,
`app/store/[slug]/page.tsx` read follow status through
`get_identity_store_follow_status_v2(uuid,uuid)`, called
`toggle_store_follow_identity(uuid)`, and displayed a real Jälgi/Jälgin button.
`app/feed/page.tsx` used `useLegacyFeed` to display followed publishers' listings.
This establishes an implemented source path; it is not a new verification of its
historical production behavior.

At the installed 1dacd60 baseline, V2 has neither a connected follow button nor
a News feed. The previous introduction release removed the inert button and
fabricated updates. Following must be completed as a coherent V2 feature before
the button or News navigation is exposed again.

## Runtime separation and source cleanup

All active public-profile routes compose the V2 profile. `/feed` redirects to
`/v2`; the old store detail validates its identifier and redirects to
`/v2/profile/<slug>`. The shared header gate uses the V2 header for `/auth` and
does not mount the old header. Those boundaries remain in place.

The complete baseline runtime import audit found ten unreachable source files:

- `app/components/site-header.tsx`;
- `src/entities/listing/api/legacyDiscoveryFeed.ts`;
- `src/entities/listing/api/legacyDiscoveryMarketplace.ts`;
- `src/entities/listing/api/legacyDiscoveryRead.ts`;
- `src/entities/listing/model/legacyDiscoveryTypes.ts`;
- `src/features/legacy-discovery/model/legacyDiscoveryPager.ts`;
- `src/features/legacy-discovery/model/useLegacyDiscoveryPager.ts`;
- `src/features/legacy-discovery/model/useLegacyDiscoveryScope.ts`;
- `src/features/legacy-discovery/model/useLegacyFeed.ts`;
- `src/features/legacy-discovery/model/useLegacyMarketplace.ts`.

These files are removed together with tests that exist solely for those retired
clients. Active location, provider controls, public-read privacy and redirect tests
remain. The audit also found a stale retirement test: it expected the root page to
redirect synchronously to `/v2`, although the accepted direct-discovery entry is
asynchronous and opens the retained search context or `/v2/products`. The test is
corrected to the actual accepted entry contract; the functioning root page is not
changed to satisfy an obsolete expectation.

The removed old header read account IDs (`follower_id`, `store_owner_id`) and
used an unscoped `feed_last_viewed_at` value. The removed feed read identity IDs
(`follower_identity_id`, `store_identity_id`), loaded the entire follow list into
the browser, and paged listings by offset and creation time. Reconnecting either
client would reintroduce an incomplete contract; reconnecting both would restore
two different models of the same feature.

Shared components are retained according to actual callers. In particular,
`LocationAutocomplete`, `legacyLocationDiscovery`, active-identity helpers,
viewer read scopes and provider controls remain required by V2. An API or SQL
function named `v1` is not, by itself, a retired user interface.

## Source evidence requiring a live database check

The July baseline `supabase/migrations/20260722173530_baseline_20260722.sql`
contains the following definitions. They are historical source evidence, not a
claim about currently installed production bodies, ACLs or exploitability.

| Object | Finding and implication |
| --- | --- |
| `get_identity_store_follow_status_v2(uuid,uuid)` and `get_store_follow_state_identity(uuid,uuid)` | Security-definer reads trust a supplied follower identity without checking the caller's ownership, availability or blocks in those bodies. |
| `get_store_follow_state_identity(uuid)` | Reads the active identity from `profiles`; its body does not verify current identity ownership or availability. |
| `toggle_store_follow_identity(uuid)` | Resolves target ownership through the profile creator, and reverses the current state. An uncertain repeated request can undo the first request. |
| `store_follows` | Mixes mandatory account IDs and nullable identity IDs. Direct INSERT policies check the account ID but do not validate ownership of the supplied identity IDs. |
| Follow grants and indexes | Baseline grants include API-role access; there are two overlapping identity uniqueness indexes. Their current definitions, effective privileges and necessity require inspection. |
| `admin_dashboard_stats()` and `admin_identities_list()` | Also read `store_follows`. A table cannot be dropped solely because the old profile page is retired. Their catalog definitions and admin boundary belong in the bounded inventory. |

Repository-wide inspection of migrations, releases and repairs found no later
source change that replaces or revokes the four follow RPCs or the old follow-table
client contract. The accepted V1 retirement closes old UI routes and selected
messaging/Storage access; the subsequent table-privilege repair concerns listings,
images and blocks. Neither is evidence that follow access is retired. Restrictions
in the synthetic `scripts/dev/schema_compose.py` fixture are not production SQL.

## Required end-to-end migration

The next following increment has one server-authoritative contract:

1. Bind authenticated account, expected active identity and target identity. Use
   canonical private/business ownership and current account/identity availability.
2. Read and set an explicit desired state. Reconcile an unknown response with a
   read; never retry the old blind toggle as if it were idempotent.
3. Check bilateral blocks and target visibility before exposing or changing the
   relationship. Identity/account/target changes retire stale client work.
4. Close obsolete direct client writes and old callable RPCs in the same reviewed
   migration, accounting for verified dependent readers. No parallel legacy
   writer remains as an untested alternative path.
5. Test the complete V2 read/write/reconciliation flow and verify the installed
   database result before showing the follow action to users.

The following inventory is deliberately read-only. It collects named catalog
objects and effective ACLs, not followers, account rows, counts or content. Missing
objects, unfamiliar dependencies and exceeded bounds remain explicit unknowns;
they do not authorize a guessed repair. See
`supabase/releases/legacy-following-audit-v1/catalog-query.sql` and the existing
scope in `profile-introduction-following-audit-20261210.md`.

Photo announcements and News follow after the completed following contract. Their
server must select eligible followed publishers before a bounded, indexed page;
it must distinguish first publication, later editing/extension and an independent
announcement. Source cleanup alone completes neither following nor News.

## Verification boundary

The associated source verification record is
`docs/continuity/proofs/legacy-following-cleanup-20261212/verification.json`.
Local tests/build and synthetic catalog checks establish only their recorded
scope. Production follow ACLs remain unverified until the exact new Mac catalog
report is returned. The previously accepted product-showcase removal is recorded
separately in `docs/continuity/profile-simplification-accepted-20261212.json`.
