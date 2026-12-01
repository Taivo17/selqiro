import type { PublicationImageJournal } from "../../../entities/listing/api/completePublicationImage";
import { isUploadUuid } from "../../../entities/listing/model/privatePublicationUpload";
import { bindFilePreparations, type PublicationFilePreparation } from "../../../entities/listing/model/publicationFilePreparation";
import { parseOfferLocationCommand, type OfferLocationCommand } from "../../../entities/location/model/offerLocation";

type LegacyJournal = PublicationImageJournal & {preparation?: readonly PublicationFilePreparation[]};
type LocationJournal = Omit<LegacyJournal, "version"> & {
  version: 2;
  locationCommand: OfferLocationCommand;
  prepareRejected?: "offer_location_expired";
};
export type JourneyJournal = LegacyJournal | LocationJournal;

export function bindOrdinaryPublicationJournal(value: JourneyJournal | null): JourneyJournal {
  if (!value || ![1, 2].includes(value.version) || !isUploadUuid(value.requestKey)
    || !Array.isArray(value.dispatched) || value.dispatched.length > 10 || !value.dispatched.every(isUploadUuid)
    || new Set(value.dispatched).size !== value.dispatched.length) throw new Error("journal_missing");
  const preparation = Object.hasOwn(value, "preparation") ? {preparation: bindFilePreparations(value.preparation)} : {};
  if (value.version === 1) return {...value, ...preparation};
  const keys = ["version", "requestKey", "dispatched", "locationCommand", "preparation", "prepareRejected"];
  if (Object.keys(value).some(key => !keys.includes(key))
    || (Object.hasOwn(value, "prepareRejected") && (value.prepareRejected !== "offer_location_expired" || value.dispatched.length)))
    throw new Error("journal_missing");
  return {...value, ...preparation, locationCommand: parseOfferLocationCommand(value.locationCommand)};
}
export function locationPreparationRejected(value: JourneyJournal | null): boolean {
  return value?.version === 2 && value.prepareRejected === "offer_location_expired";
}
/** Images retain their accepted v1 journal shape. Image dispatch updates are
 * merged into the original versioned journal by the owning publication session. */
export function publicationImageJournal(value: JourneyJournal): PublicationImageJournal {
  return {version: 1, requestKey: value.requestKey, dispatched: value.dispatched};
}
