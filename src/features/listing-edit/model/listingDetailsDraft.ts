import { bindListingDetailsCommand, type ListingDetailsSnapshot } from "../../../entities/listing/model/listingDetailsEdit";
import type { ListingEditKey } from "../../../entities/listing/model/listingEditSnapshot";
import { offerLocationCommand, offerLocationDirty, restoredOfferLocationDraft,
  type OfferLocationDraft } from "../../../entities/location/model/offerLocation";

export type ListingDetailsDraft = Readonly<{fields: Readonly<Record<string, string>>; location: OfferLocationDraft}>;
export function listingDetailsDraft(snapshot: ListingDetailsSnapshot): ListingDetailsDraft {
  return Object.freeze({fields: Object.freeze({...snapshot.fields}), location: restoredOfferLocationDraft(snapshot.location,
    {country: snapshot.country ?? "", city: snapshot.city ?? ""})});
}
export function listingDetailsChanges(snapshot: ListingDetailsSnapshot, draft: ListingDetailsDraft): Record<string, string> {
  return Object.fromEntries(Object.entries(draft.fields).filter(([key, value]) => value !== snapshot.fields[key]));
}
export function listingDetailsDirty(snapshot: ListingDetailsSnapshot, draft: ListingDetailsDraft): boolean {
  return Object.keys(listingDetailsChanges(snapshot, draft)).length > 0 || offerLocationDirty(draft.location);
}
export function listingDetailsCommand(key: ListingEditKey, snapshot: ListingDetailsSnapshot,
  draft: ListingDetailsDraft, requestKey: string) {
  return bindListingDetailsCommand({key, baseline: snapshot, changes: listingDetailsChanges(snapshot, draft),
    location: offerLocationCommand(draft.location), requestKey});
}
