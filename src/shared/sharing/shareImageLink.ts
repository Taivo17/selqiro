import { HOSTED_PORTAL_ORIGIN } from "../config/hostedPreviewProtocol";
import type { OfferKind } from "../marketplace/offerTheme";
import { publicOfferUrl } from "./offerLink";

export type ShareImageKind = OfferKind | "shop";

/** Only the server-issued profile slug and the fixed shop anchor are shareable. */
export function publicShopUrl(slug: string): string | null {
  if (typeof slug !== "string" || !/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,127}$/.test(slug)) return null;
  return HOSTED_PORTAL_ORIGIN + "/v2/profile/" + slug + "#store";
}

export function publicShareUrl(kind: ShareImageKind, id: string): string | null {
  return kind === "shop" ? publicShopUrl(id) : publicOfferUrl(kind, id);
}

export function shareImagePath(kind: ShareImageKind, id: string): string | null {
  return publicShareUrl(kind, id) ? "/api/v2/share-image/" + kind + "/" + id : null;
}
