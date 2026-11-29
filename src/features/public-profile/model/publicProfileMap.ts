import type { PublicProfile } from "../../../entities/profile/model/types";
import { parseCoarseProfileLocation, type CoarseProfileLocation } from "../../../entities/profile/model/publicProfileLocation";
import { locationText } from "../../../entities/location/model/location";
import { pointMapUrls } from "../../../entities/location/model/mapUrls";
import { matchingPublicBusinessPoint } from "../../../entities/profile/model/publicProfileMap";

type MapProfile = Pick<PublicProfile, "identityType" | "locationVisibility" | "mapLocation" | "country" | "city">;

export function visibleProfileMapLocation(profile: MapProfile): CoarseProfileLocation | null {
  if (profile.locationVisibility !== "city"
    && !(profile.identityType === "business" && profile.locationVisibility === "exact")) return null;
  if (profile.identityType !== "private" && profile.identityType !== "business") return null;
  const location = parseCoarseProfileLocation(profile.mapLocation);
  return location && location.place_name === profile.city && location.country_name === profile.country ? location : null;
}

/** Isolated renderer contract: only the approved coarse centre goes to OSM. */
export function publicProfileMapUrls(value: CoarseProfileLocation): Readonly<{embedUrl: string; mapUrl: string}> | null {
  const location = parseCoarseProfileLocation(value);
  if (!location) return null;
  // No marker: the saved centre is not the person's home or business premises.
  const urls = pointMapUrls(location, location.precision === "region" ? 8 : 12, false);
  return urls ? Object.freeze({embedUrl: urls.embed, mapUrl: urls.larger}) : null;
}

type BusinessMapProfile = MapProfile & Pick<PublicProfile, "businessAddress" | "businessMapPoint">;
export function visibleProfileBusinessPoint(profile: BusinessMapProfile) {
  return matchingPublicBusinessPoint(profile.businessMapPoint, {...profile, mapLocation: visibleProfileMapLocation(profile)});
}

/** A business-confirmed point takes precedence; an unconfirmed address stays coarse. */
export function publicProfileDisplayMap(profile: BusinessMapProfile) {
  const point = visibleProfileBusinessPoint(profile);
  if (point) {
    const urls = pointMapUrls(point);
    if (urls) return Object.freeze({embedUrl: urls.embed, mapUrl: urls.larger, exact: true});
  }
  const location = visibleProfileMapLocation(profile), urls = location ? publicProfileMapUrls(location) : null;
  return urls ? Object.freeze({...urls, exact: false}) : null;
}

/** An explicit user click opens the already-public business address in Google Maps. */
export function publicBusinessMapUrl(profile: BusinessMapProfile): string | null {
  if (profile.identityType !== "business" || profile.locationVisibility !== "exact"
    || !locationText(profile.businessAddress, 240) || !locationText(profile.country, 100)
    || !locationText(profile.city, 120)) return null;
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  const point = visibleProfileBusinessPoint(profile);
  url.searchParams.set("query", point ? `${point.latitude},${point.longitude}`
    : [...new Set([profile.businessAddress, profile.city, profile.country])].join(", "));
  // Maps URLs have a documented maximum length, even for percent-encoded text.
  return url.href.length <= 2048 ? url.href : null;
}
