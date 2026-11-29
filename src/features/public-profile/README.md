# Public Profile feature

Public Profile owns the V2 public profile / brand space workflow.

It uses the profile entity API.

Current scope:

- real profile header data
- real avatar/logo
- real banner
- real bio/location/type

Still skeleton:

- product showcases
- listings
- services
- updates

## Location map (ASUKOHT-1C)

`PublicProfileLocationCard` composes the map model and translated copy. The
model chooses a matching confirmed business point only for business/exact
visibility; otherwise it keeps the unmarked city/region map. Hidden locations
render neither map nor address link. The shared map URL builder performs only
rendering; it cannot authorize publication or geocode a text address.

The owner confirms a new point in the existing profile editor. Public profile
reads never invoke geocoding. Existing offerings, their locations and search
order are outside this change.
