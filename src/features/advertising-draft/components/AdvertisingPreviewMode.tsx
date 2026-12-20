"use client";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {advertisingDraftMessages} from "../model/messages";
import type {AdvertisingPreviewLayout} from "./AdvertisingBannerImage";

export default function AdvertisingPreviewMode({value, onChange}: {
  value: AdvertisingPreviewLayout; onChange: (value: AdvertisingPreviewLayout) => void;
}) {
  const {t} = useV2Translation(advertisingDraftMessages);
  const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
  return <div role="group" aria-label={t("previewMode")} className="inline-flex max-w-full flex-wrap rounded-full border border-neutral-200 bg-white p-1">
    {(["desktop", "mobile"] as const).map(mode => <button key={mode} type="button" aria-pressed={value === mode}
      onClick={() => onChange(mode)} className={`${button} ${value === mode ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
        {mode === "desktop" ? <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 21h8M12 16v5" /></>
          : <><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M10 18h4" /></>}
      </svg>
      {t(mode)}
    </button>)}
  </div>;
}
