import { uiMessage } from "@/lib/i18n/interfaceMessage";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { PUBLIC_SEARCH_PAGE_SIZE, publicSearchError, type PublicSearchInput } from "../model/publicSearch";
import type { PublicSearchPage } from "../model/publicSearchResponse";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { parsePublicMarketplace } from "../model/publicRead/publicMarketplace";

/** One server page. No fallback reader, per-card lookup or browser dataset filtering. */
export async function searchPublicListings(input: PublicSearchInput, signal: AbortSignal): Promise<PublicSearchPage> {
  const validation = publicSearchError(input);
  if (validation) throw new Error(validation);
  if (!v2IntegrationEnabled()) throw new Error(uiMessage("could_not_load_listings_check_your_connection_and_try_again"));
  const {data, error} = await supabaseBrowserClient.rpc("search_public_marketplace_v2", {
    p_search_query: input.query.trim(), p_category: input.category || null,
    p_subcategory: input.subcategory || null, p_detail_category: input.detailCategory || null,
    p_condition: input.condition || null, p_location_query: input.location.trim(),
    p_result_limit: PUBLIC_SEARCH_PAGE_SIZE, p_result_offset: input.offset,
    p_identity_id: null, p_transaction_kind: input.transactionKind || null,
  }).abortSignal(signal);
  if (error) throw new Error(uiMessage("could_not_load_listings_check_your_connection_and_try_again"));
  return parsePublicMarketplace(data, input.offset, PUBLIC_SEARCH_PAGE_SIZE);
}
