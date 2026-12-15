"use client";
import Link from "next/link";
import type { MouseEvent } from "react";
import type { PublicSearchCard } from "../../../entities/listing/model/publicSearchResponse";
import { getListingPriceDisplay } from "../../../entities/listing/model/priceDisplay";
import { horsePriceDisplay } from "../../../entities/horse-offer/model/publicHorse";
import { listingTransactionKindLabel } from "../../../entities/listing/model/listingOfferPresentation";
import ListingPrice from "../../../entities/listing/ui/ListingPrice";
import { usePublicImage } from "../../../shared/media/usePublicImage";
import { publicMediaVariant } from "../../../shared/media/publicMediaVariant";
import { PublicImageRetry, PublicImageStatus } from "../../../shared/media/PublicImageStatus";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { newsMessages } from "../model/newsMessages";

export function newsListingHref(item: Pick<PublicSearchCard, "id" | "contentType">) {
  return `${item.contentType === "horse_offer" ? "/v2/horse-offer/" : "/v2/listing/"}${encodeURIComponent(item.id)}`;
}
export default function NewsListingPreview({item, onOpen}: {
  item: PublicSearchCard;
  onOpen: (event: MouseEvent<HTMLAnchorElement>, item: PublicSearchCard) => void;
}) {
  const {language, t} = useV2Translation(newsMessages);
  const {ref: imageRef, key: imageKey, src: imageSource, failed: imageFailed, loading: imageLoading,
    onLoad: imageLoaded, onError: imageErrored, retry: imageRetry} = usePublicImage(publicMediaVariant(item.imageUrl, "card"), true);
  return <article data-news-anchor={`${item.contentType ?? "listing"}:${item.id}`} className="relative h-full min-w-0 overflow-hidden rounded-2xl border border-amber-200 bg-white">
    <Link href={newsListingHref(item)} prefetch={false} onClick={event => onOpen(event, item)}
      className="flex h-full flex-col p-2.5 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-amber-700">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100">
        {item.imageUrl ? <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={imageKey} ref={imageRef} src={imageSource} alt="" decoding="async" referrerPolicy="no-referrer"
            onLoad={imageLoaded} onError={imageErrored} className={`h-full w-full object-cover ${imageFailed ? "invisible" : ""}`} />
          <PublicImageStatus loading={imageLoading} failed={imageFailed} />
        </> : <span className="flex h-full items-center justify-center text-xs text-neutral-500">{t("noImage")}</span>}
      </div>
      {item.contentType !== "horse_offer" && item.terms ? <p className="mt-2 text-xs font-bold text-amber-800">{listingTransactionKindLabel(item.terms.transaction_kind, language)}</p> : null}
      <h3 className="mt-2 line-clamp-2 break-words text-sm font-bold leading-5 sm:text-base">{item.title || t("untitled")}</h3>
      <ListingPrice terms={item.contentType === "horse_offer" ? null : item.terms}
        price={item.horsePrice ? horsePriceDisplay(item.horsePrice, language) : item.displayPrice ?? getListingPriceDisplay({price: item.price, priceAmount: item.priceAmount})}
        className="mt-auto pt-3" labelClassName="text-base" />
    </Link>
    {item.imageUrl && imageFailed ? <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex aspect-[4/3] items-center justify-center pt-10"><PublicImageRetry onRetry={imageRetry} /></div> : null}
  </article>;
}
