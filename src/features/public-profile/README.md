# Public Profile feature

Public Profile composes the V2 public profile / brand space. The profile entity
API supplies the public header and introduction; offering sections use their
own bounded public readers and availability rules.

## Current composition

- Real profile header, avatar/logo and cover image.
- One optional, persistent text introduction from the saved `bio`. Empty text
  omits the section; line breaks are preserved.
- Real public services, listings and eligible job offers, using the existing
  section expansion and navigation contracts.
- Profile type, available website, location information and map.
- Existing provider controls with their availability and visibility checks.

The 11 December 2026 product decision keeps the introduction text-only and
retires the separate public product-showcase block. `PublicProfilePage` no
longer mounts the showcase section or owns its expansion state. This is a
presentation change: saved showcases, images, their server contracts and old
owner modules are not deleted or converted into announcements.

## Planned content

Following, real image announcements and the News feed remain separate next
increments. Announcements will carry fresh information and photo examples;
the profile must not substitute hardcoded sample announcements for saved data.
See `docs/architecture/profile-content-decision-20261211.md` and the earlier
`profile-introduction-following-audit-20261210.md` for the decision and the
bounded following-catalog prerequisite.

## Location map (ASUKOHT-1C)

`PublicProfileLocationCard` composes the map model and translated copy. The
model chooses a matching confirmed business point only for business/exact
visibility; otherwise it keeps the unmarked city/region map. Hidden locations
render neither map nor address link. The shared map URL builder performs only
rendering; it cannot authorize publication or geocode a text address.

The owner confirms a new point in the existing profile editor. Public profile
reads never invoke geocoding. Offer locations and discovery order retain their
existing contracts.
