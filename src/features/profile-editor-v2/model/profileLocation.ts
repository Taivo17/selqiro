import { parseSelectedLocation, sameSelectedLocation, type LocationSuggestion, type SelectedLocation, type LocationCommand } from "../../../entities/location/model/location";
import { parseBusinessAddressPoint, sameBusinessAddressPoint, type BusinessAddressPoint, type BusinessAddressSuggestion,
  type BusinessAddressCommand } from "../../../entities/location/model/businessAddress";
import { parseProfileSnapshot, profilePatch, sameProfilePatch, ProfileEditorError, type ProfileEditorActor,
  type ProfileEditorPatch, type ProfileEditorSnapshot } from "../../profile-editor/model/profileEditor";

export type ProfileLocationSnapshot = Readonly<{profile: ProfileEditorSnapshot; location: SelectedLocation | null;
  address_point: BusinessAddressPoint | null}>;
export type ProfileLocationFailureKind = "authChanged" | "actorChanged" | "forbidden" | "conflict" | "invalid" | "unknown"
  | "selectionExpired" | "unavailable" | "rateLimited";
export class ProfileLocationError extends Error {
  constructor(readonly kind: ProfileLocationFailureKind) { super(kind); this.name = "ProfileLocationError"; }
}
export type ProfileLocationDraft = Readonly<{mode: "keep" | "editing" | "select" | "clear";
  countryCode: string | null; countryQuery: string; placeQuery: string; selection: LocationSuggestion | null}>;
export type ProfileAddressDraft = Readonly<{mode: "keep" | "select" | "clear"; selection: BusinessAddressSuggestion | null}>;
export type ProfileLocationSave = Readonly<{profile: ProfileEditorPatch; command: LocationCommand; expectedLocation: SelectedLocation | null;
  addressCommand: BusinessAddressCommand; expectedAddress: BusinessAddressPoint | null}>;
export const savedProfileAddressDraft = (): ProfileAddressDraft => Object.freeze({mode: "keep", selection: null});

export function parseProfileLocationSnapshot(value: unknown, actor: ProfileEditorActor): ProfileLocationSnapshot {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ProfileLocationError("unknown");
  const row = value as Record<string, unknown>;
  if (Object.keys(row).length !== 3 || !["profile", "location", "address_point"].every(key => Object.hasOwn(row, key))) throw new ProfileLocationError("unknown");
  let profile: ProfileEditorSnapshot;
  try { profile = parseProfileSnapshot(row.profile, actor); } catch { throw new ProfileLocationError("unknown"); }
  const location = row.location === null ? null : parseSelectedLocation(row.location);
  if ((row.location !== null && !location) || (location && (profile.country !== location.country_name || profile.city !== location.place_name)))
    throw new ProfileLocationError("unknown");
  const address_point = row.address_point === null ? null : parseBusinessAddressPoint(row.address_point);
  if ((row.address_point !== null && !address_point) || (address_point && (profile.identity_type !== "business" || !location
    || address_point.country_code !== location.country_code || address_point.address_text !== profile.address_text))) throw new ProfileLocationError("unknown");
  return Object.freeze({profile, location, address_point});
}
export function savedProfileLocationDraft(saved: Pick<ProfileLocationSnapshot, "profile" | "location">): ProfileLocationDraft {
  return Object.freeze({mode: "keep", countryCode: saved.location?.country_code ?? null,
    countryQuery: saved.profile.country, placeQuery: saved.profile.city, selection: null});
}
export function expectedProfileLocation(saved: SelectedLocation | null, draft: ProfileLocationDraft): SelectedLocation | null {
  return draft.mode === "keep" ? saved : draft.mode === "select" ? draft.selection?.location ?? null : null;
}
export function profileLocationMatches(snapshot: ProfileLocationSnapshot, pending: ProfileLocationSave): boolean {
  return sameProfilePatch(snapshot.profile, pending.profile) && sameSelectedLocation(snapshot.location, pending.expectedLocation)
    && sameBusinessAddressPoint(snapshot.address_point, pending.expectedAddress);
}
export function expectedProfileAddress(saved: BusinessAddressPoint | null, draft: ProfileAddressDraft): BusinessAddressPoint | null {
  return draft.mode === "keep" ? saved : draft.mode === "select" ? draft.selection?.point ?? null : null;
}
export function copyProfileLocationSave(profile: ProfileEditorPatch, draft: ProfileLocationDraft, saved: SelectedLocation | null,
  addressDraft: ProfileAddressDraft, savedAddress: BusinessAddressPoint | null): ProfileLocationSave {
  if (draft.mode === "editing" || (draft.mode === "select" && !draft.selection)) throw new ProfileLocationError("invalid");
  if (addressDraft.mode === "select" && (!addressDraft.selection || profile.location_visibility !== "exact")) throw new ProfileLocationError("invalid");
  const command: LocationCommand = draft.mode === "select" ? Object.freeze({action: "select", proof: draft.selection!.proof})
    : Object.freeze({action: draft.mode === "clear" ? "clear" : "keep"});
  const addressCommand: BusinessAddressCommand = addressDraft.mode === "select" ? Object.freeze({action: "select", proof: addressDraft.selection!.proof})
    : Object.freeze({action: addressDraft.mode === "clear" ? "clear" : "keep"});
  const expectedLocation = expectedProfileLocation(saved, draft), expectedAddress = expectedProfileAddress(savedAddress, addressDraft);
  if (expectedAddress && (!expectedLocation || expectedAddress.country_code !== expectedLocation.country_code
    || expectedAddress.address_text !== profile.address_text)) throw new ProfileLocationError("invalid");
  return Object.freeze({profile: profilePatch(profile), command, expectedLocation, addressCommand, expectedAddress});
}
export function profileLocationFailure(error: unknown): ProfileLocationError {
  if (error instanceof ProfileLocationError) return error;
  if (error instanceof ProfileEditorError) return new ProfileLocationError(error.kind);
  const row = error as {code?: unknown; message?: unknown} | null;
  const known = [
    ["42501", "PROFILE_EDITOR_AUTH_CHANGED", "authChanged"], ["42501", "PROFILE_EDITOR_ACTOR_CHANGED", "actorChanged"],
    ["42501", "PROFILE_EDITOR_FORBIDDEN", "forbidden"], ["40001", "PROFILE_EDITOR_CONFLICT", "conflict"],
    ["22023", "PROFILE_EDITOR_INVALID_INPUT", "invalid"],
  ] as const;
  return new ProfileLocationError(known.find(([code, message]) => row?.code === code && row?.message === message)?.[2] ?? "unknown");
}
