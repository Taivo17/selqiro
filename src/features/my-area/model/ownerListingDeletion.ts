import type { ListingActivityActor } from "../../../entities/listing/model/listingRenewal";
import { isRenewableListingId } from "../../../entities/listing/model/listingActivity";
import { isUploadUuid } from "../../../entities/listing/model/privatePublicationUpload";
import type { FinalReceipt } from "../../../server/listing-publication/final/finalContract";
import type { OwnerContentRemovalInput } from "../../../entities/owner-content-removal/model/contract";
import type { LegacyListingRemovalCommand } from "../../../entities/legacy-listing-removal/model/contract";
import type { MyAreaMarketplaceItemRow } from "./myAreaMarketplaceItemRow";

export type OwnerListingDeleteTarget = Readonly<{
  key: string; title: string; contentType: "listing" | "horse_offer"; contentId: string;
  actor: Readonly<ListingActivityActor>; ordinaryReceipt: FinalReceipt | null;
  removal: OwnerContentRemovalInput | null; legacyRemoval: LegacyListingRemovalCommand | null;
}>;

export function validateListingDeleteRow(row: MyAreaMarketplaceItemRow, actor: ListingActivityActor): void {
  if (row.identityId !== actor.identityId || !isUploadUuid(actor.userId) || !isUploadUuid(actor.identityId)
    || row.key !== `${row.contentType}:${row.contentId}`
    || !(row.contentType === "listing" ? isRenewableListingId(row.contentId) : isUploadUuid(row.contentId)))
    throw new Error("listing_deletion_context");
}
