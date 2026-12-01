import { parseOfferLocationCommand, type OfferLocationCommand } from "../../location/model/offerLocation";
import { uploadRecord } from "./privatePublicationUpload";
import { bindPrepareListingPublicationCommand } from "../../../server/listing-publication/attempts/prepareInput";

/** The existing listing payload stays byte-for-byte within its v1 contract.
 * Coordinates and proofs belong to a separate immutable command attachment. */
export function bindPrepareListingWithLocationCommand(value: unknown) {
  const command = uploadRecord(value, ["expectedUserId", "expectedIdentityId", "requestKey", "listing", "images", "locationCommand"]);
  const { locationCommand, ...legacy } = command;
  return {
    legacy: bindPrepareListingPublicationCommand(legacy as Parameters<typeof bindPrepareListingPublicationCommand>[0]),
    locationCommand: parseOfferLocationCommand(locationCommand),
  };
}

export function captureListingOfferLocation(value: OfferLocationCommand, now = Date.now()): OfferLocationCommand {
  const command = parseOfferLocationCommand(value);
  if (command.action === "select" && command.selection.expires_at <= Math.floor(now / 1000)) throw new Error("offer_location_expired");
  return command;
}

/** This exact error is emitted only before publication preparation or after a
 * proven transaction rollback. A timeout or generic SQL refusal never qualifies. */
export function isListingLocationExpiryResponse(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return Object.keys(row).length === 3 && row.error === "offer_location"
    && row.code === "offer_location_expired" && row.prepared === false;
}
