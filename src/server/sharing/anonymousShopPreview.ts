import "server-only";
import { privateUploadHttp, type UploadFetch } from "../../entities/listing/api/privateUploadHttp";
import { parsePublicProfileMarketplaceV2 } from "../../entities/listing/model/publicRead/publicProfileMarketplaceV2";
import { publicShopUrl } from "../../shared/sharing/shareImageLink";
import { anonymousHeaders, publicPreviewImage, type AnonymousPreviewConfig, type PublicOfferPreview } from "./anonymousOfferPreview";

/** This RPC resolves a single active account and its visible offers in one snapshot.
 * Read just the newest public card. Do not query the owner's profile or contact fields. */
export async function readAnonymousShopPreview(slug: string, config: AnonymousPreviewConfig,
  fetcher: UploadFetch = fetch): Promise<PublicOfferPreview | null> {
  const url = publicShopUrl(slug), headers = anonymousHeaders(config);
  if (typeof window !== "undefined" || !url || !headers) return null;
  const request = {sellerSlug: slug, storeCategoryId: null, limit: 1, offset: 0};
  try {
    const response = await privateUploadHttp(fetcher, config.projectOrigin + "/rest/v1/rpc/get_public_profile_marketplace_v2", {
      method: "POST", headers, body: JSON.stringify({
        p_seller_slug: slug, p_store_category_id: null, p_result_limit: request.limit, p_result_offset: request.offset,
      }),
    }, {timeoutMs: 5000, responseBytes: 65536});
    if (response.status !== 200 || response.json === null) return null;
    const page = parsePublicProfileMarketplaceV2(response.json, request);
    const item = page.items[0];
    if (!page.profileAvailable || !item) return null;
    // The strict parser validates seller_type for both supported variants, but
    // the UI model discards it for horse offers. Never print a private name.
    const wire = response.json as {items: {seller_type: string}[]};
    const name = wire.items[0].seller_type === "business" ? item.sellerName.replace(/\s+/gu, " ").trim() : "";
    const title = name && Array.from(name).length <= 160 && !/[\p{Cc}\p{Cf}@]|https?:|www\.|(?:\d[ -]?){7}/iu.test(name)
      ? name : "Selqiro pood";
    const count = page.totalCount;
    return Object.freeze({
      url, title, shopCount: count,
      description: count + (count === "1" ? " avalik kuulutus Selqiros." : " avalikku kuulutust Selqiros."),
      image: publicPreviewImage(item.imageUrl, item.contentType === "horse_offer" ? "horse" : "listing", config.projectOrigin),
    });
  } catch { return null; }
}
