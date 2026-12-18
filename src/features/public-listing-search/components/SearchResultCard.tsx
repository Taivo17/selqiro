"use client";

import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";


import { publicUiMessages } from "@/lib/i18n/catalogs/publicUi";


import Link from "next/link";
import { listingTransactionKindLabel } from "../../../entities/listing/model/listingOfferPresentation";
import ListingPrice from "../../../entities/listing/ui/ListingPrice";
import { getListingPriceDisplay } from "../../../entities/listing/model/priceDisplay";
import { useRef, type MouseEvent } from "react";
import type { PublicSearchCard } from "../../../entities/listing/model/publicSearchResponse";
import { publicCategoryPath } from "../../../entities/listing/model/publicSearch";
import { saveListingReturnContext } from "../../listing-navigation/model/listingReturnContext";
import { saveSearchReturnWindow, type SearchReturnWindow } from "../model/searchReturnWindow";
import { horsePriceDisplay } from "../../../entities/horse-offer/model/publicHorse";
import { usePublicImage } from "../../../shared/media/usePublicImage";
import { publicMediaVariant } from "../../../shared/media/publicMediaVariant";
import { PublicImageRetry, PublicImageStatus } from "../../../shared/media/PublicImageStatus";
import FeaturedBadge from "../../../shared/discovery/FeaturedBadge";
import { getFeaturedOfferCardClass } from "../../../shared/marketplace/offerTheme";

export default function SearchResultCard({item, returnWindow, distance, onRemember, compact = false, featured = false, featuredReturn = false}: {item: PublicSearchCard; returnWindow?: SearchReturnWindow;
  distance?: string | null; onRemember?: (item: PublicSearchCard, top: number) => void; compact?: boolean; featured?: boolean; featuredReturn?: boolean}) {
  const { language: uiLanguage, t } = useV2Translation(publicUiMessages);
  const {ref: imageRef, key: imageKey, src: imageSource, failed: imageFailed, loading: imageLoading, onLoad: imageLoaded, onError: imageErrored, retry: imageRetry} = usePublicImage(publicMediaVariant(item.imageUrl, "card"), true);

  const ref = useRef<HTMLElement>(null);
  function remember(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const top = ref.current?.getBoundingClientRect().top || 0;
    if (!featuredReturn && item.contentType !== "horse_offer") {
      const context = saveListingReturnContext({source: "products", listingId: item.id, cardViewportTop: top});
      if (returnWindow) saveSearchReturnWindow(context, returnWindow);
    }
    onRemember?.(item, top);
  }
  const category = publicCategoryPath({category: item.category || "", subcategory: item.subcategory || "",
    detailCategory: item.detailCategory || ""}, uiLanguage);
  const country = item.contentType === "horse_offer" && item.country === "EE"
    ? uiLanguage === "et" ? "Eesti" : "Estonia" : item.country;
  const place = [...new Set([item.city, country].filter(Boolean))].join(" · ");
  return (
    <article ref={ref} data-listing-card-id={item.id} className={`relative h-full min-w-0 rounded-[26px] border shadow-sm ${featured ? getFeaturedOfferCardClass(item.contentType === "horse_offer" ? "horse" : "listing") : "border-black/5 bg-white"}`}>
      <Link href={(item.contentType === "horse_offer" ? "/v2/horse-offer/" : "/v2/listing/") + encodeURIComponent(item.id)} prefetch={false} onClick={remember}
        className="flex h-full flex-col p-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500">
        {featured ? <FeaturedBadge /> : null}
        <div className={`relative flex w-full items-center justify-center overflow-hidden rounded-[20px] bg-neutral-100 ${compact ? "aspect-[2/1]" : "aspect-[4/3] md:aspect-[16/10]"}`}>
          {item.imageUrl ? <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={imageKey} ref={imageRef} src={imageSource} alt="" decoding="async" onLoad={imageLoaded} onError={imageErrored}
              referrerPolicy="no-referrer" className={`h-full w-full object-cover object-[center_42%] ${imageFailed ? "invisible" : ""}`} />
            <PublicImageStatus failed={imageFailed} loading={imageLoading} />
          </>
            : <span className="text-sm text-neutral-500">{t("no_image")}</span>}
        </div>
        {!compact && item.contentType !== "horse_offer" && item.terms ? <p className="mt-3 text-xs font-bold text-amber-800">{listingTransactionKindLabel(item.terms.transaction_kind, uiLanguage)}</p> : null}
        <h3 className={`${compact ? "mt-2 text-base" : "mt-4 text-lg"} line-clamp-2 break-words font-black leading-tight`}>{item.title || t("untitled_listing")}</h3>
        {!compact && item.description ? <p className="mt-2 line-clamp-2 break-words text-sm leading-6 text-neutral-600">{item.description}</p> : null}
        <p className={`mt-2 text-xs text-neutral-500 ${compact ? "line-clamp-1" : "line-clamp-2"}`}>{!compact && category ? category + " · " : ""}{item.sellerName || t("seller")}</p>
        {distance ? <p className={`mt-2 font-semibold text-amber-900 ${compact ? "text-xs" : "text-sm"}`}>{distance}</p> : null}
        <div className={`mt-auto flex flex-wrap items-end justify-between gap-2 ${compact ? "pt-2" : "pt-4"}`}>
          <ListingPrice terms={item.contentType === "horse_offer" ? null : item.terms} price={item.horsePrice ? horsePriceDisplay(item.horsePrice, uiLanguage) : item.displayPrice ?? getListingPriceDisplay({ price: item.price, priceAmount: item.priceAmount })} />
          <p className="text-right text-xs text-neutral-500">{place || t("location_unspecified")}</p>
        </div>
      </Link>
      {imageFailed ? <div className={`pointer-events-none absolute inset-x-3 top-3 flex items-center justify-center ${compact ? "aspect-[2/1] pt-14" : "aspect-[4/3] pt-20 md:aspect-[16/10]"}`}>
        <PublicImageRetry onRetry={imageRetry} />
      </div> : null}
    </article>
  );
}
