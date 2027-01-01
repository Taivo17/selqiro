import "server-only";
import { listingShareTitle } from "../../shared/sharing/listingShareTitle";
import type { Metadata } from "next";
import type { OfferKind } from "../../shared/marketplace/offerTheme";
import { HOSTED_PORTAL_ORIGIN } from "../../shared/config/hostedPreviewProtocol";
import { publicShareUrl, shareImagePath, type ShareImageKind } from "../../shared/sharing/shareImageLink";
import type { PublicOfferPreview } from "./anonymousOfferPreview";
import { publishedPreview } from "./sharePreview";

export function offerMetadata(kind: ShareImageKind, id: string, preview: PublicOfferPreview | null): Metadata {
  const route = shareImagePath(kind, id);
  if (!route || !preview || preview.url !== publicShareUrl(kind, id)) return {
    title: "Selqiro", description: "Products, services and job opportunities on Selqiro.",
    robots: {index: false, follow: false},
    openGraph: {type: "website", siteName: "Selqiro", title: "Selqiro", images: []},
    twitter: {card: "summary", title: "Selqiro", images: []},
  };
  const url = HOSTED_PORTAL_ORIGIN + route;
  // A fragment scrolls the browser, but does not define a separate HTTP document.
  const canonical = preview.url.split("#")[0];
  const {title, description} = preview;
  // Some recipients use only the social title. Keep the document title and URL stable.
  const socialTitle = kind === "listing" ? listingShareTitle(title, preview.price) : title;
  return {
    metadataBase: new URL(HOSTED_PORTAL_ORIGIN), title: title + " | Selqiro", description,
    alternates: {canonical},
    openGraph: {type: "website", siteName: "Selqiro", title: socialTitle, description, url: canonical,
      images: [{url, alt: socialTitle, type: "image/png", width: 1200, height: 630}]},
    twitter: {card: "summary_large_image", title: socialTitle, description, images: [url]},
  };
}

export async function generateOfferMetadata(kind: OfferKind, id: string): Promise<Metadata> {
  return offerMetadata(kind, id, await publishedPreview(kind, id));
}

// Profiles without public merchandise keep their existing page defaults.
export async function generateShopMetadata(slug: string): Promise<Metadata> {
  const preview = await publishedPreview("shop", slug);
  return preview ? offerMetadata("shop", slug, preview) : {};
}
