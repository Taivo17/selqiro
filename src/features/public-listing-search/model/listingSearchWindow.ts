import type { PublicSearchCard, PublicSearchPage } from "../../../entities/listing/model/publicSearchResponse";
import { appendUnique } from "../../../shared/discovery/scrollPages";

export type ListingSearchWindow = PublicSearchPage & {firstOffset: number; origins: Record<string, number>};
export const listingSearchId = (item: PublicSearchCard) => `${item.contentType ?? "listing"}:${item.id}`;
export function mergeListingSearchWindows(before: ListingSearchWindow, after: ListingSearchWindow): ListingSearchWindow {
  return {...after, items: appendUnique(before.items, after.items, listingSearchId), firstOffset: before.firstOffset,
    origins: {...after.origins, ...before.origins}};
}
