import { searchPublicListings } from "../../../entities/listing/api/searchPublicListings";
import { PUBLIC_SEARCH_PAGE_SIZE, type PublicSearchInput } from "../../../entities/listing/model/publicSearch";
import { readSearchReturnWindow } from "./searchReturnWindow";
import { listingSearchId, mergeListingSearchWindows, type ListingSearchWindow } from "./listingSearchWindow";

export const MAX_LISTING_RESTORE_REQUESTS = 8;
export async function readListingSearchPage(input: PublicSearchInput, signal: AbortSignal): Promise<ListingSearchWindow> {
  const page = await searchPublicListings(input, signal);
  return {...page, firstOffset: input.offset, origins: Object.fromEntries(page.items.map(item => [listingSearchId(item), input.offset]))};
}
/** Returning from a card re-reads at most eight pages. Deep visits resume around
 * that card, rather than downloading every earlier page in a long search. */
export async function readPublicListingWindow(input: PublicSearchInput, signal: AbortSignal): Promise<ListingSearchWindow> {
  const saved = readSearchReturnWindow(input.offset);
  const firstOffset = saved && saved.loadedOffset - input.offset >= MAX_LISTING_RESTORE_REQUESTS * PUBLIC_SEARCH_PAGE_SIZE
    ? saved.targetOffset : input.offset;
  let page = await readListingSearchPage({...input, offset: firstOffset}, signal), requests = 1;
  while (saved && page.nextOffset !== null && page.nextOffset <= saved.loadedOffset && requests < MAX_LISTING_RESTORE_REQUESTS) {
    if (signal.aborted) throw new Error("listing_search_cancelled");
    if (page.nextOffset <= page.offset) throw new Error("listing_search_did_not_advance");
    page = mergeListingSearchWindows(page, await readListingSearchPage({...input, offset: page.nextOffset}, signal));
    requests += 1;
  }
  return page;
}
