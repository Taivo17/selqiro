"use client";
import {useId} from "react";
import type {AdDraftPresentation} from "../../../entities/advertising-draft/model/presentation";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {advertisingDraftMessages} from "../model/messages";

export default function AdvertisingFormatChoice({value, disabled, onChange}: {
  value: AdDraftPresentation["format"]; disabled: boolean; onChange: (value: AdDraftPresentation["format"]) => void;
}) {
  const {t} = useV2Translation(advertisingDraftMessages), id = useId();
  return <fieldset disabled={disabled} aria-describedby={`${id}-help`} className="mb-7 min-w-0 border-b border-neutral-100 pb-7">
    <legend className="text-xl font-black text-neutral-950">{t("formatTitle")}</legend>
    <p id={`${id}-help`} className="mt-2 text-sm leading-6 text-neutral-500">{t("formatHelp")}</p>
    <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
      {(["banner", "card"] as const).map(format => <label key={format}
        className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-2xl border p-4 ${value === format ? "border-emerald-700 bg-emerald-50 text-emerald-950" : "border-neutral-300 bg-white text-neutral-800"} ${disabled ? "cursor-default opacity-60" : ""}`}>
        <input type="radio" name={`${id}-format`} value={format} checked={value === format}
          onChange={() => onChange(format)} className="mt-1 shrink-0 accent-emerald-700" />
        <span className="min-w-0"><span className="block text-sm font-bold">{t(format === "banner" ? "formatBanner" : "formatCard")}</span>
          <span className="mt-1 block text-sm leading-6 text-neutral-600">{t(format === "banner" ? "formatBannerHelp" : "formatCardHelp")}</span></span>
      </label>)}
    </div>
  </fieldset>;
}
