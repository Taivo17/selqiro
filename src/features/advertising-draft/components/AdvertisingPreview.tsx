"use client";

import {useId, useState} from "react";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {normalizeAdvertisingDestination, type AdvertisingDraftFields} from "../model/creative";
import {advertisingDraftMessages} from "../model/messages";
import AdvertisingBannerPreview from "./AdvertisingBannerPreview";
import AdvertisingCardPreview from "./AdvertisingCardPreview";
import AdvertisingPreviewMode from "./AdvertisingPreviewMode";
import type {AdvertisingPreviewLayout} from "./AdvertisingBannerImage";

/** Omitted mobile URL uses the main image. Null preserves a selected-but-not-ready
 * phone image instead of silently showing different artwork. */
type Props = Readonly<{fields: AdvertisingDraftFields; imageUrl: string | null; mobileImageUrl?: string | null}>;

/** A creative preview only: no destination fetch, navigation, impression or purchase. */
export default function AdvertisingPreview({fields, imageUrl, mobileImageUrl}: Props) {
  const {t} = useV2Translation(advertisingDraftMessages);
  const [mode, setMode] = useState<AdvertisingPreviewLayout>("desktop");
  const headingId = useId(), banner = fields.presentation.format === "banner";
  const selectedImageUrl = mode === "mobile" && mobileImageUrl !== undefined ? mobileImageUrl : imageUrl;
  const hasPlaceholders = !fields.advertiserName.trim() || !fields.headline.trim()
    || !normalizeAdvertisingDestination(fields.destinationUrl) || !banner && !fields.description.trim();
  return <section aria-labelledby={headingId} className="min-w-0 rounded-[28px] border border-neutral-200 bg-neutral-50 p-4 sm:p-6">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 id={headingId} className="text-xl font-black text-neutral-950">{t("previewTitle")}</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">{t("previewHelp")}</p>
      </div>
      <AdvertisingPreviewMode value={mode} onChange={setMode} />
    </div>
    <p className="mt-5 text-xs font-semibold tracking-wide text-neutral-500">{t("previewOnly")}</p>
    <div className={`@container mx-auto mt-3 min-w-0 transition-[max-width] duration-200 motion-reduce:transition-none ${mode === "mobile" ? "max-w-[360px]" : "max-w-none"}`}>
      {banner ? <AdvertisingBannerPreview fields={fields} imageUrl={selectedImageUrl} mode={mode} />
        : <AdvertisingCardPreview fields={fields} imageUrl={selectedImageUrl} mode={mode} />}
    </div>
    {banner ? <div className="mt-3 space-y-1 text-xs leading-5 text-neutral-500">
      <p>{t(mode === "desktop" ? "bannerRatioDesktop" : "bannerRatioMobile")}</p>
      {mode === "mobile" ? <p>{t(mobileImageUrl !== undefined ? "mobileImageSeparate" : "mobileImageShared")}</p> : null}
      <p>{t("bannerLinkHelp")}</p>
      {mode === "mobile" ? <p>{t("bannerMobileHelp")}</p> : null}
    </div> : null}
    {hasPlaceholders ? <p className="mt-3 text-xs leading-5 text-neutral-500">{t("previewPlaceholders")}</p> : null}
  </section>;
}
