"use client";
import Link from "next/link";
import type { MouseEvent } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { serviceEditorMessages } from "../../service-editor/model/serviceEditorMessages";
import { serviceLocationLabel, servicePriceLabel, type PublicServiceOffer } from "../../../entities/service/model/publicService";
import { usePublicImage } from "../../../shared/media/usePublicImage";
import { publicMediaVariant } from "../../../shared/media/publicMediaVariant";
import { PublicImageRetry, PublicImageStatus } from "../../../shared/media/PublicImageStatus";
import FeaturedBadge from "../../../shared/discovery/FeaturedBadge";
import { getFeaturedOfferCardClass } from "../../../shared/marketplace/offerTheme";

export default function ServiceDiscoveryCard({service, categoryLabel, onRemember, distance, compact = false, featured = false}: {
  service: PublicServiceOffer; categoryLabel: string; distance?: string | null;
  onRemember: (event: MouseEvent<HTMLAnchorElement>, serviceId: string) => void;
  compact?: boolean; featured?: boolean;
}) {
  const {language, t} = useV2Translation(serviceEditorMessages);
  const {ref: imageRef, key: imageKey, src: imageSource, failed: imageFailed, loading: imageLoading, onLoad: imageLoaded, onError: imageErrored, retry: imageRetry} = usePublicImage(publicMediaVariant(service.images[0]?.url, "card"), true);
  return <article data-service-card-id={service.id} className={`relative h-full min-w-0 rounded-[26px] border p-3 shadow-sm ${featured ? getFeaturedOfferCardClass("service") : "border-black/5 bg-white"}`}>
    <Link href={`/v2/service/${service.id}`} prefetch={false} onClick={event => onRemember(event, service.id)} aria-label={t("openService", {title: service.title})}
      className="group flex h-full flex-col rounded-[20px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600">
      {featured ? <FeaturedBadge /> : null}
      {/* Already processed media retains the endpoint's publication checks. */}
      {service.images[0] ? <div className={`relative w-full overflow-hidden rounded-[20px] bg-neutral-100 ${compact ? "aspect-[2/1]" : "aspect-[4/3]"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={imageKey} ref={imageRef} src={imageSource} alt="" decoding="async" onLoad={imageLoaded} onError={imageErrored}
          className={`h-full w-full object-cover ${imageFailed ? "invisible" : ""}`} referrerPolicy="no-referrer" />
        <PublicImageStatus failed={imageFailed} loading={imageLoading} />
      </div>
        : <div className={`flex items-center justify-center rounded-[20px] bg-neutral-100 text-neutral-500 ${compact ? "aspect-[2/1]" : "aspect-[4/3]"}`}>{t("noImage")}</div>}
      <div className={`flex flex-1 flex-col space-y-2 px-1 pb-2 ${compact ? "pt-2" : "pt-4"}`}>
        {!compact ? <p className="text-xs font-bold text-teal-800">{categoryLabel}</p> : null}
        <h3 className={`break-words font-black group-hover:underline ${compact ? "line-clamp-2 text-base leading-tight" : "text-xl"}`}>{service.title}</h3>
        {!compact ? <p className="line-clamp-2 break-words text-sm leading-6 text-neutral-600">{service.description}</p> : null}
        <p className={`line-clamp-1 text-neutral-500 ${compact ? "text-xs" : "text-sm"}`}>{service.sellerName}</p>
        {!compact ? <p className="text-sm text-neutral-500">{serviceLocationLabel(service) || t("locationMissing")}</p> : null}
        {distance ? <p className="text-sm font-semibold text-teal-900">{distance}</p> : null}
        <p className={`mt-auto pt-2 font-black ${compact ? "text-base" : "text-xl"}`}>{servicePriceLabel(service, language)}</p>
        {compact ? <p className="line-clamp-1 text-xs text-neutral-500">{serviceLocationLabel(service) || t("locationMissing")}</p> : null}</div>
    </Link>
    {imageFailed ? <div className={`pointer-events-none absolute inset-x-3 top-3 flex items-center justify-center ${compact ? "aspect-[2/1] pt-14" : "aspect-[4/3] pt-20"}`}>
      <PublicImageRetry onRetry={imageRetry} />
    </div> : null}
  </article>;
}
