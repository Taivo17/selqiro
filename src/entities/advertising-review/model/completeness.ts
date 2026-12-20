import {parseAdDraftFields, type AdDraftRecord} from "../../advertising-draft/model/protocol";
import {normalizeAdvertisingDestination} from "../../advertising-draft/model/destination";

/** Completeness and URL syntax only, never a reputation check or publication
 * permission. The service rechecks the saved record and SQL binds its revision. */
export function adReviewSubmissionReady(record: AdDraftRecord | null): boolean {
  if (!record?.draft?.photo) return false;
  try {
    const fields = parseAdDraftFields(record.draft.fields);
    const encoded = JSON.parse(record.draft.fields);
    const banner = encoded.version === 3 && encoded.presentation.format === "banner";
    return !!fields.advertiserName.trim() && !!fields.headline.trim() && (banner || !!fields.description.trim())
      && !!normalizeAdvertisingDestination(fields.destinationUrl) && !!fields.countryCode && !!fields.surface
      && (fields.scope !== "local" || !!fields.centerId);
  } catch {return false;}
}
