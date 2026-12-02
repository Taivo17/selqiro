import "server-only";
import { validEditUuid } from "../../../entities/listing/model/listingEditSnapshot";
import { validListingDetailText } from "../../../entities/listing/model/listingDetailFields";
import { parseOfferLocationCommand } from "../../../entities/location/model/offerLocation";
import type { UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import type { PublicationRuntimeConfig } from "./integrationRuntime";
import { prepareOfferLocationCommand } from "../../offer-location/selection";
import { LocationError } from "../../profile-location/errors";

export const listingDetailsActions = {
  "owner-edit-details-read": {name: "get_my_listing_details_v1", keys: ["p_listing_id", "p_expected_identity_id", "p_expected_actor_id"]},
  "owner-edit-details-save": {name: "save_my_listing_details_v1", keys: ["p_listing_id", "p_expected_identity_id", "p_expected_actor_id",
    "p_request_key", "p_expected_baseline", "p_detail_changes", "p_location_command"]},
} as const;
/** The SQL CAS binds the actor, listing and raw-row baseline. This adapter turns
 * an actor-bound provider proof into a one-use private ticket, never browser coordinates. */
export async function prepareListingDetailsArgs(config: PublicationRuntimeConfig, token: string,
  input: Record<string, unknown>, signal: AbortSignal, fetcher: UploadFetch) {
  if (!validEditUuid(input.p_request_key) || typeof input.p_expected_baseline !== "string"
    || !/^[a-f0-9]{64}$/.test(input.p_expected_baseline) || !input.p_detail_changes
    || typeof input.p_detail_changes !== "object" || Array.isArray(input.p_detail_changes)) throw new Error("input");
  const changes = input.p_detail_changes as Record<string, unknown>;
  if (Object.keys(changes).length > 64 || Object.entries(changes).some(([key, value]) =>
    !/^[a-z][a-z0-9_]{0,99}$/.test(key) || !validListingDetailText(value, key))) throw new Error("input");
  let command;
  try { command = parseOfferLocationCommand(input.p_location_command); } catch { throw new Error("input"); }
  const args = {...input, p_detail_changes: Object.freeze({...changes})};
  const location = await prepareOfferLocationCommand(config, token,
    {userId: String(input.p_expected_actor_id), identityId: String(input.p_expected_identity_id)}, "listing",
    input.p_request_key, command, signal, {fetcher});
  return {...args, p_location_command: location};
}
export function listingDetailsPreparationError(error: unknown): {code: string; message: string} | null {
  if (error instanceof LocationError) {
    if (error.code === "selectionExpired") return {code: "22023", message: "listing_details_location_expired"};
    if (["authChanged", "actorChanged", "forbidden"].includes(error.code))
      return {code: "42501", message: "listing_details_identity_required"};
    if (error.code === "invalid") return {code: "22023", message: "listing_details_invalid"};
    if (error.code === "conflict") return {code: "40001", message: "listing_details_conflict"};
  }
  if (error instanceof Error && error.message === "input") return {code: "22023", message: "listing_details_invalid"};
  return null;
}
