"use client";
import Link from "next/link";
import type { MouseEvent } from "react";
import { servicePriceLabel, type PublicServiceOffer } from "../../../entities/service/model/publicService";
import { usePublicImage } from "../../../shared/media/usePublicImage";
import { publicMediaVariant } from "../../../shared/media/publicMediaVariant";
import { PublicImageRetry, PublicImageStatus } from "../../../shared/media/PublicImageStatus";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { newsMessages } from "../model/newsMessages";

export function newsServiceHref(item: Pick<PublicServiceOffer, "id">) {
  return `/v2/service/${encodeURIComponent(item.id)}`;
}
export default function NewsServicePreview({item, onOpen}: {
  item: PublicServiceOffer;
  onOpen: (event: MouseEvent<HTMLAnchorElement>, item: PublicServiceOffer) => void;
}) {
  const {language, t} = useV2Translation(newsMessages), image = item.images[0]?.url;
  const {ref: imageRef, key: imageKey, src: imageSource, failed: imageFailed, loading: imageLoading,
    onLoad: imageLoaded, onError: imageErrored, retry: imageRetry} = usePublicImage(publicMediaVariant(image, "card"), true);
  return <article data-news-anchor={`service:${item.id}`} className="relative h-full min-w-0 overflow-hidden rounded-2xl border border-teal-200 bg-white">
    <Link href={newsServiceHref(item)} prefetch={false} onClick={event => onOpen(event, item)}
      className="flex h-full flex-col p-2.5 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-teal-700">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100">
        {image ? <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={imageKey} ref={imageRef} src={imageSource} alt="" decoding="async" referrerPolicy="no-referrer"
            onLoad={imageLoaded} onError={imageErrored} className={`h-full w-full object-cover ${imageFailed ? "invisible" : ""}`} />
          <PublicImageStatus loading={imageLoading} failed={imageFailed} />
        </> : <span className="flex h-full items-center justify-center text-xs text-neutral-500">{t("noImage")}</span>}
      </div>
      <h3 className="mt-2 line-clamp-2 break-words text-sm font-bold leading-5 sm:text-base">{item.title}</h3>
      <p className="mt-auto pt-3 text-base font-bold text-neutral-950">{servicePriceLabel(item, language)}</p>
    </Link>
    {image && imageFailed ? <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex aspect-[4/3] items-center justify-center pt-10"><PublicImageRetry onRetry={imageRetry} /></div> : null}
  </article>;
}
