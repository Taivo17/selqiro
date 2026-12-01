import "server-only";
import { bindPrepareListingWithLocationCommand } from "../../../entities/listing/model/listingOfferLocationCommand";
import type { PublicationRuntimeConfig } from "../journey/integrationRuntime";
import type { UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { prepareOfferLocationCommand } from "../../offer-location/selection";
import { LocationError } from "../../profile-location/errors";

export const listingLocationExpired = Object.freeze({error: "offer_location", code: "offer_location_expired", prepared: false});

export async function prepareListingWithLocationArgs(config: PublicationRuntimeConfig, token: string,
  input: unknown, signal: AbortSignal, fetcher: UploadFetch) {
  const bound = bindPrepareListingWithLocationCommand(input), legacy = bound.legacy;
  const command = await prepareOfferLocationCommand(config, token,
    {userId: legacy.p_expected_user_id, identityId: legacy.p_expected_identity_id}, "listing",
    legacy.p_request_key, bound.locationCommand, signal, {fetcher});
  return {...legacy, p_location_command: command};
}

/** Only exact expiry before the domain wrapper, or the wrapper's atomic expiry
 * rollback, permits editing again. Transport failures remain uncertain. */
export function listingLocationProofExpired(error: unknown): boolean {
  return error instanceof LocationError && error.code === "selectionExpired";
}
export function listingLocationSqlExpired(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return row.code === "22023" && row.message === "LOCATION_SELECTION_EXPIRED";
}
