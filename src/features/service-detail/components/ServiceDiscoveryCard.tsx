"use client";
import Link from "next/link";
import type { MouseEvent } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { serviceEditorMessages } from "../../service-editor/model/serviceEditorMessages";
import { serviceLocationLabel, servicePriceLabel, type PublicServiceOffer } from "../../../entities/service/model/publicService";
import { usePublicImage } from "../../../shared/media/usePublicImage";
import { publicMediaVariant } from "../../../shared/media/publicMediaVariant";
import { PublicImageRetry, PublicImageStatus } from "../../../shared/media/PublicImageStatus";

export default function ServiceDiscoveryCard({service, categoryLabel, onRemember, distance}: {
  service: PublicServiceOffer; categoryLabel: string; distance?: string | null;
  onRemember: (event: MouseEvent<HTMLAnchorElement>, serviceId: string) => void;
}) {
  const {language, t} = useV2Translation(serviceEditorMessages);
  const {ref: imageRef, key: imageKey, src: imageSource, failed: imageFailed, loading: imageLoading, onLoad: imageLoaded, onError: imageErrored, retry: imageRetry} = usePublicImage(publicMediaVariant(service.images[0]?.url, "card"), true);
  return <article data-service-card-id={service.id} className="relative min-w-0 rounded-[26px] border border-black/5 bg-white p-3 shadow-sm">
    <Link href={`/v2/service/${service.id}`} prefetch={false} onClick={event => onRemember(event, service.id)} aria-label={t("openService", {title: service.title})}
      className="group block rounded-[20px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600">
      {/* Already processed media retains the endpoint's publication checks. */}
      {service.images[0] ? <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-neutral-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={imageKey} ref={imageRef} src={imageSource} alt="" decoding="async" onLoad={imageLoaded} onError={imageErrored}
          className={`h-full w-full object-cover ${imageFailed ? "invisible" : ""}`} referrerPolicy="no-referrer" />
        <PublicImageStatus failed={imageFailed} loading={imageLoading} />
      </div>
        : <div className="flex aspect-[4/3] items-center justify-center rounded-[20px] bg-neutral-100 text-neutral-500">{t("noImage")}</div>}
      <div className="space-y-2 px-1 pb-2 pt-4"><p className="text-xs font-bold text-teal-800">{categoryLabel}</p>
        <h3 className="break-words text-xl font-black group-hover:underline">{service.title}</h3><p className="line-clamp-2 break-words text-sm leading-6 text-neutral-600">{service.description}</p>
        <p className="text-sm text-neutral-500">{service.sellerName}</p><p className="text-sm text-neutral-500">{serviceLocationLabel(service) || t("locationMissing")}</p>
        {distance ? <p className="text-sm font-semibold text-teal-900">{distance}</p> : null}
        <p className="pt-2 text-xl font-black">{servicePriceLabel(service, language)}</p></div>
    </Link>
    {imageFailed ? <div className="pointer-events-none absolute inset-x-3 top-3 flex aspect-[4/3] items-center justify-center pt-20">
      <PublicImageRetry onRetry={imageRetry} />
    </div> : null}
  </article>;
}
