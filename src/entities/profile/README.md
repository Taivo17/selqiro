# Profile entity

Profile entity owns public profile / brand space data for V2 production code.

Public profile should use existing public profile RPCs instead of reading many tables directly in UI.

Initial source:

- get_store_by_slug

V2 production rule:

Public Profile UI should not query Supabase directly.

## Public location and business point

`getPublicProfileBySlug` joins the canonical profile with bounded media and
`get_public_profile_location_v2` reads. A successful unavailable result closes
the view; a technical map failure preserves the profile without coordinates.
The exact point attaches only to the same visible business address and country.

`publicProfileLocation.ts` retains the original coarse v1 parser.
`publicProfileMap.ts` defines the additive v2 projection with a minimal public
business point, excluding provider IDs and selection proofs. Private profiles
remain coarse. Database eligibility and public projection are authoritative;
the renderer independently checks matching fields and visibility.

See `docs/architecture/business-address-point-v1-20261129.md`.
