import "server-only";
import { hostedPortalRequested } from "../../shared/config/v2Integration";
import { publicShareUrl, type ShareImageKind } from "../../shared/sharing/shareImageLink";
import { readAnonymousOfferPreview } from "./anonymousOfferPreview";
import { readAnonymousShopPreview } from "./anonymousShopPreview";

/** The metadata reader and PNG handler share exactly the same anonymous projection.
 * A request does not get to select an origin, a credential, a photo or any text. */
export async function publishedPreview(kind: ShareImageKind, id: string) {
  const projectOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!hostedPortalRequested() || !projectOrigin || !publicKey || !publicShareUrl(kind, id)) return null;
  const config = {projectOrigin, publicKey};
  return kind === "shop" ? readAnonymousShopPreview(id, config) : readAnonymousOfferPreview(kind, id, config);
}
