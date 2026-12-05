import "server-only";
import { uploadRecord } from "../../../entities/listing/model/privatePublicationUpload";
import { bindPrepareListingWithLocationCommand } from "../../../entities/listing/model/listingOfferLocationCommand";
import { parseListingOfferTerms, readListingOfferTerms, listingOfferTermsProblem } from "../../../entities/listing/model/listingOfferTerms";
import { normalizeListingPriceWire } from "../../../entities/listing/model/listingPriceInput";
import { prepareListingWithLocationArgs } from "../attempts/prepareWithLocation";
import type { PublicationRuntimeConfig } from "./integrationRuntime";
import type { UploadFetch } from "../../../entities/listing/api/privateUploadHttp";

/** Terms are captured separately from the unchanged, canonical publication payload. */
export async function prepareListingWithTermsArgs(config: PublicationRuntimeConfig, token: string,
  input: unknown, signal: AbortSignal, fetcher: UploadFetch) {
  let command: Record<string, unknown>, terms;
  try {
    const row = uploadRecord(input,
      ["expectedUserId", "expectedIdentityId", "requestKey", "listing", "images", "locationCommand", "terms"]);
    const {terms: rawTerms, ...rest} = row;
    terms = parseListingOfferTerms(rawTerms);
    const bound = bindPrepareListingWithLocationCommand(rest);
    if (listingOfferTermsProblem(terms, bound.legacy.p_input.price.kind, bound.legacy.p_input.category_path))
      throw new Error("input");
    command = {expectedUserId: bound.legacy.p_expected_user_id,
      expectedIdentityId: bound.legacy.p_expected_identity_id, requestKey: bound.legacy.p_request_key,
      listing: bound.legacy.p_input, images: bound.legacy.p_images, locationCommand: bound.locationCommand};
  } catch { throw new Error("input"); }
  const withLocation = await prepareListingWithLocationArgs(config, token, command, signal, fetcher);
  return {...withLocation, p_terms: terms};
}

const atomicKeys = ["p_terms_change", "p_expected_terms_revision", "p_price_change", "p_expected_price_revision"] as const;
function revision(value: unknown): boolean {
  return typeof value === "string" && /^(0|[1-9][0-9]{0,18})$/.exec(value)?.[0] === value
    && BigInt(value) <= BigInt("9223372036854775807");
}
/** Partial money/terms commands cannot cross the application boundary. SQL owns CAS and null-history authorization. */
export function listingOwnerTermsKeys(input: Record<string, unknown>): string[] {
  const present = atomicKeys.filter(key => Object.hasOwn(input, key));
  if (!present.length) return [];
  if (present.length !== atomicKeys.length || !revision(input.p_expected_terms_revision)
    || !revision(input.p_expected_price_revision)) throw new Error("input");
  try {
    readListingOfferTerms(input.p_terms_change);
    normalizeListingPriceWire(input.p_price_change);
  } catch { throw new Error("input"); }
  return [...atomicKeys];
}
