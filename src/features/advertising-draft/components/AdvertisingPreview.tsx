"use client";

import { useId, useState } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { normalizeAdvertisingDestination, type AdvertisingDraftFields } from "../model/creative";
import { advertisingDraftMessages } from "../model/messages";

type Props = Readonly<{ fields: AdvertisingDraftFields; imageUrl: string | null }>;

/** A creative preview only: no destination fetch, navigation, impression or purchase. */
export default function AdvertisingPreview({ fields, imageUrl }: Props) {
  const { t } = useV2Translation(advertisingDraftMessages);
  const [mode, setMode] = useState<"desktop" | "mobile">("desktop");
  const headingId = useId();
  const destination = normalizeAdvertisingDestination(fields.destinationUrl);
  const hasPlaceholders = !fields.advertiserName.trim() || !fields.headline.trim()
    || !fields.description.trim() || !destination;
  // The controller owns creation/revocation. Remote or data image sources are never loaded here.
  const localImage = imageUrl?.startsWith("blob:") ? imageUrl : null;
  const toggleClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

  return (
    <section aria-labelledby={headingId} className="min-w-0 rounded-[28px] border border-neutral-200 bg-neutral-50 p-4 sm:p-6">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={headingId} className="text-xl font-black text-neutral-950">{t("previewTitle")}</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-neutral-500">{t("previewHelp")}</p>
        </div>
        <div role="group" aria-label={t("previewMode")} className="inline-flex shrink-0 rounded-full border border-neutral-200 bg-white p-1">
          <button type="button" aria-pressed={mode === "desktop"} onClick={() => setMode("desktop")}
            className={`${toggleClass} ${mode === "desktop" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
              <rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 21h8M12 16v5" />
            </svg>
            {t("desktop")}
          </button>
          <button type="button" aria-pressed={mode === "mobile"} onClick={() => setMode("mobile")}
            className={`${toggleClass} ${mode === "mobile" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
              <rect x="6" y="2" width="12" height="20" rx="3" /><path d="M10 18h4" />
            </svg>
            {t("mobile")}
          </button>
        </div>
      </div>

      <p className="mt-5 text-xs font-semibold tracking-wide text-neutral-500">{t("previewOnly")}</p>
      <div className={`@container mx-auto mt-3 min-w-0 transition-[max-width] duration-200 motion-reduce:transition-none ${mode === "mobile" ? "max-w-[360px]" : "max-w-none"}`}>
        <article className={`min-w-0 overflow-hidden rounded-[24px] border border-neutral-200 bg-white p-4 shadow-sm ${mode === "desktop" ? "@[480px]:flex @[480px]:items-center @[480px]:gap-5" : ""}`}>
          <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-neutral-100 ${mode === "desktop" ? "mb-4 aspect-[16/7] w-full @[480px]:mb-0 @[480px]:aspect-square @[480px]:w-28 @[720px]:w-36" : "mb-4 aspect-[16/8] w-full"}`}>
            {localImage
              // eslint-disable-next-line @next/next/no-img-element -- Local blob preview; no server or image optimizer request.
              ? <img src={localImage} alt={t("previewImageAlt")} className="h-full w-full object-contain" />
              : <div className="flex flex-col items-center gap-2 px-4 text-center text-xs leading-5 text-neutral-400">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7">
                  <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8" cy="8" r="1.5" /><path d="m4 18 5-6 4 4 3-4 5 6" />
                </svg>
                <span>{t("previewImage")}</span>
              </div>}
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
        </article>
      </div>
      {hasPlaceholders ? <p className="mt-3 text-xs leading-5 text-neutral-500">{t("previewPlaceholders")}</p> : null}
    </section>
  );
}
