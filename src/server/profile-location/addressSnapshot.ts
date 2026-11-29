import "server-only";
import { parseBusinessAddressPoint, type BusinessAddressPoint } from "../../entities/location/model/businessAddress";
import { exactLocationKeys, parseSelectedLocation, type SelectedLocation } from "../../entities/location/model/location";
import { parseProfileSnapshot, type ProfileEditorActor, type ProfileEditorSnapshot } from "../../features/profile-editor/model/profileEditor";
import { locationFail } from "./errors";

export type AddressProfileSnapshot = Readonly<{profile: ProfileEditorSnapshot; location: SelectedLocation | null; address_point: BusinessAddressPoint | null}>;
export function parseAddressProfileSnapshot(value: unknown, actor: ProfileEditorActor): AddressProfileSnapshot {
  if (!exactLocationKeys(value, ["profile", "location", "address_point"])) return locationFail("unknown");
  let profile: ProfileEditorSnapshot;
  try { profile = parseProfileSnapshot(value.profile, actor); } catch { return locationFail("unknown"); }
  const location = value.location === null ? null : parseSelectedLocation(value.location);
  const point = value.address_point === null ? null : parseBusinessAddressPoint(value.address_point);
  if ((value.location !== null && !location) || (value.address_point !== null && !point)
    || (location && (location.country_name !== profile.country || location.place_name !== profile.city))
    || (point && (profile.identity_type !== "business" || !location || point.country_code !== location.country_code
      || point.address_text !== profile.address_text))) return locationFail("unknown");
  return Object.freeze({profile, location, address_point: point});
}
