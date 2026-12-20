"use client";
import {useState} from "react";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {normalizeAdvertisingDestination, type AdvertisingDraftFields} from "../model/creative";
import {advertisingDraftMessages} from "../model/messages";
import AdvertisingBannerImage, {type AdvertisingPreviewLayout} from "./AdvertisingBannerImage";

/** Prepared artwork carries its own design. Disclosure and a text equivalent
 * stay outside the artwork; this private preview never opens its destination. */
export default function AdvertisingBannerPreview({fields, imageUrl, mode}: {
  fields: AdvertisingDraftFields; imageUrl: string | null; mode: AdvertisingPreviewLayout;
}) {
  const {t} = useV2Translation(advertisingDraftMessages);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const localImage = imageUrl?.startsWith("blob:") ? imageUrl : null;
  const hasImage = !!localImage && failedImage !== localImage;
  const summary = fields.headline.trim() || t("bannerSummaryPlaceholder");
  const destination = normalizeAdvertisingDestination(fields.destinationUrl);
  const showSummary = mode === "mobile" || !hasImage;
  return <figure className="min-w-0 overflow-hidden rounded-[24px] border border-neutral-200 bg-white shadow-sm">
    <AdvertisingBannerImage imageUrl={localImage} fit={fields.presentation[mode]} layout={mode} alt=""
      onDimensions={dimensions => {if (!dimensions && localImage) setFailedImage(localImage);}}
      fallback={<span className="max-w-lg break-words [overflow-wrap:anywhere]">{localImage ? t("bannerImageError") : t("bannerPreviewImage")}</span>} />
    <figcaption className="min-w-0 border-t border-neutral-100 px-4 py-3 sm:px-5">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="shrink-0 rounded-md border border-neutral-200 px-2 py-0.5 text-[11px] font-semibold text-neutral-600">{t("advertisement")}</span>
          <span className="min-w-0 text-xs font-semibold text-neutral-700 [overflow-wrap:anywhere]">{fields.advertiserName.trim() || t("previewAdvertiser")}</span>
        </div>
        <span dir="ltr" className="min-w-0 break-all text-xs text-neutral-500">{destination?.domain || t("previewDestination")}</span>
      </div>
      {localImage && !hasImage ? <p className="mt-3 text-sm leading-6 text-rose-700">{t("bannerImageError")}</p> : null}
      <div className={showSummary ? "mt-3 min-w-0" : "sr-only"}>
        <h3 className="text-base font-bold leading-6 text-neutral-950 [overflow-wrap:anywhere]">{summary}</h3>
        {fields.description.trim() ? <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-600 [overflow-wrap:anywhere]">{fields.description.trim()}</p> : null}
      </div>
    </figcaption>
  </figure>;
}
