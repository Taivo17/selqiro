"use client";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {normalizeAdvertisingDestination, type AdvertisingDraftFields} from "../model/creative";
import {advertisingDraftMessages} from "../model/messages";
import {ADVERTISING_CARD_RATIOS} from "../model/imageFrame";
import AdvertisingFittedImage from "./AdvertisingFittedImage";
import type {AdvertisingPreviewLayout} from "./AdvertisingBannerImage";

/** Existing image-and-text card; the sample action remains non-interactive. */
export default function AdvertisingCardPreview({fields, imageUrl, mode}: {
  fields: AdvertisingDraftFields; imageUrl: string | null; mode: AdvertisingPreviewLayout;
}) {
  const {t} = useV2Translation(advertisingDraftMessages);
  const destination = normalizeAdvertisingDestination(fields.destinationUrl);
  const localImage = imageUrl?.startsWith("blob:") ? imageUrl : null;
  return <article className={`min-w-0 overflow-hidden rounded-[24px] border border-neutral-200 bg-white p-4 shadow-sm ${mode === "desktop" ? "@[480px]:flex @[480px]:items-center @[480px]:gap-5" : ""}`}>
    <div className={`shrink-0 overflow-hidden rounded-2xl bg-neutral-100 ${mode === "desktop" ? "mx-auto mb-4 w-28 @[480px]:mx-0 @[480px]:mb-0 @[720px]:w-36" : "mb-4 w-full"}`}>
      <AdvertisingFittedImage imageUrl={localImage} fit={fields.presentation[mode]} alt={t("previewImageAlt")}
        aspectRatio={ADVERTISING_CARD_RATIOS[mode]}
        fallback={localImage ? t("bannerImageError") : <div className="flex flex-col items-center gap-2 px-4 text-center text-xs leading-5 text-neutral-400">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
            <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8" cy="8" r="1.5" /><path d="m4 18 5-6 4 4 3-4 5 6" />
          </svg>
          <span>{t("previewImage")}</span>
        </div>} />
    </div>
    <div className="min-w-0 flex-1">
      <div className="mb-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="shrink-0 rounded-md border border-neutral-200 px-2 py-0.5 text-[11px] font-semibold text-neutral-500">{t("advertisement")}</span>
        <span className="min-w-0 break-words text-xs font-medium text-neutral-500 [overflow-wrap:anywhere]">{fields.advertiserName.trim() || t("previewAdvertiser")}</span>
      </div>
      <h3 className="break-words text-lg font-black leading-snug text-neutral-950 [overflow-wrap:anywhere]">{fields.headline.trim() || t("previewHeadline")}</h3>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-600 [overflow-wrap:anywhere]">{fields.description.trim() || t("previewDescription")}</p>
      <div className={`mt-4 flex min-w-0 flex-wrap items-center justify-between gap-3 ${mode === "desktop" ? "@[720px]:mt-3" : ""}`}>
        <span dir="ltr" className="min-w-0 break-all text-xs text-neutral-500">{destination?.domain || t("previewDestination")}</span>
        <span className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-neutral-950 px-4 py-2 text-sm font-bold text-white">
          {t("learnMore")}
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>
        </span>
      </div>
    </div>
  </article>;
}
