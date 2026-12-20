"use client";

import { useId, useMemo } from "react";
import { COUNTRY_CODES, getLocationCountryName } from "../../../entities/location/model/countries";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { ADVERTISING_DRAFT_LIMITS, type AdvertisingDraftFields, type AdvertisingDraftTextField } from "../model/creative";
import { advertisingDraftMessages } from "../model/messages";
import AdvertisingLocalPlace from "./AdvertisingLocalPlace";

type Props = Readonly<{
  fields: AdvertisingDraftFields;
  onChange: (field: AdvertisingDraftTextField, value: string) => void;
  issues: Partial<Record<keyof AdvertisingDraftFields, string>>;
  disabled: boolean;
}>;

const inputClass = "min-h-12 w-full min-w-0 rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-950 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 disabled:bg-neutral-50 disabled:text-neutral-500";
const labelClass = "block text-sm font-bold text-neutral-900";
const helpClass = "mt-2 text-sm leading-6 text-neutral-500";

/** Editing is deliberately separate from readiness: partial drafts can be saved. */
export default function AdvertisingFields({ fields, onChange, issues, disabled }: Props) {
  const { language, t } = useV2Translation(advertisingDraftMessages);
  const prefix = useId();
  const banner = fields.presentation.format === "banner";
  const id = (field: string) => `${prefix}-${field}`;
  const countries = useMemo(() => COUNTRY_CODES.map(code => ({ code, name: getLocationCountryName(code, language) }))
    .sort((a, b) => a.name.localeCompare(b.name, language)), [language]);
  const describedBy = (field: keyof AdvertisingDraftFields, help = true, count = false) =>
    [help ? id(`${field}-help`) : null, count ? id(`${field}-count`) : null, issues[field] ? id(`${field}-issue`) : null]
      .filter(Boolean).join(" ") || undefined;
  const issue = (field: keyof AdvertisingDraftFields) => issues[field]
    ? <p id={id(`${field}-issue`)} className="mt-2 text-sm font-medium leading-6 text-rose-700">{issues[field]}</p> : null;
  const count = (field: "advertiserName" | "headline" | "description") =>
    <span id={id(`${field}-count`)} className="shrink-0 text-xs tabular-nums text-neutral-500">
      {t("characterCount", { count: fields[field].length, max: ADVERTISING_DRAFT_LIMITS[field] })}
    </span>;

  return (
    <div className={banner ? "grid min-w-0 gap-8 lg:grid-cols-2" : "min-w-0 space-y-8"}>
      <section aria-labelledby={id("creative-heading")} className="min-w-0 space-y-5">
        <div>
          <h2 id={id("creative-heading")} className="text-xl font-black text-neutral-950">{t("creativeTitle")}</h2>
          <p className={helpClass}>{t("creativeHelp")}</p>
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor={id("advertiserName")} className={labelClass}>{t("advertiserName")}</label>
            {count("advertiserName")}
          </div>
          <input id={id("advertiserName")} name="advertiserName" value={fields.advertiserName}
            onChange={event => onChange("advertiserName", event.target.value)} maxLength={ADVERTISING_DRAFT_LIMITS.advertiserName}
            placeholder={t("advertiserPlaceholder")} autoComplete="off" disabled={disabled} className={inputClass}
            aria-required="true" aria-invalid={!!issues.advertiserName} aria-describedby={describedBy("advertiserName", true, true)} />
          <p id={id("advertiserName-help")} className={helpClass}>{t("advertiserHelp")}</p>
          {issue("advertiserName")}
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor={id("headline")} className={labelClass}>{t(banner ? "bannerSummary" : "headline")}</label>
            {count("headline")}
          </div>
          <input id={id("headline")} name="headline" value={fields.headline} onChange={event => onChange("headline", event.target.value)}
            maxLength={ADVERTISING_DRAFT_LIMITS.headline} placeholder={t(banner ? "bannerSummaryPlaceholder" : "headlinePlaceholder")} autoComplete="off"
            disabled={disabled} className={inputClass} aria-required="true" aria-invalid={!!issues.headline}
            aria-describedby={describedBy("headline", banner, true)} />
          {banner ? <p id={id("headline-help")} className={helpClass}>{t("bannerSummaryHelp")}</p> : null}
          {issue("headline")}
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor={id("description")} className={labelClass}>{t(banner ? "bannerDescription" : "description")}</label>
            {count("description")}
          </div>
          <textarea id={id("description")} name="description" value={fields.description}
            onChange={event => onChange("description", event.target.value)} maxLength={ADVERTISING_DRAFT_LIMITS.description}
            placeholder={t("descriptionPlaceholder")} rows={3} disabled={disabled}
            className={`${inputClass} resize-y`} aria-required={!banner} aria-invalid={!!issues.description}
            aria-describedby={describedBy("description", false, true)} />
          {issue("description")}
        </div>

        <div>
          <label htmlFor={id("destinationUrl")} className={`${labelClass} mb-2`}>{t("destinationUrl")}</label>
          <input id={id("destinationUrl")} name="destinationUrl" type="text" inputMode="url" value={fields.destinationUrl}
            onChange={event => onChange("destinationUrl", event.target.value)} maxLength={ADVERTISING_DRAFT_LIMITS.destinationUrl}
            placeholder="https://www.example.com" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            disabled={disabled} className={inputClass} aria-required="true" aria-invalid={!!issues.destinationUrl}
            aria-describedby={describedBy("destinationUrl")} />
          <p id={id("destinationUrl-help")} className={helpClass}>{t("destinationHelp")}</p>
          {issue("destinationUrl")}
        </div>
      </section>

      <section aria-labelledby={id("audience-heading")} className={`min-w-0 border-t border-neutral-100 pt-6 ${banner ? "lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8" : ""}`}>
        <h2 id={id("audience-heading")} className="text-xl font-black text-neutral-950">{t("audienceTitle")}</h2>
        <div className="mt-5 grid min-w-0 gap-5 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor={id("countryCode")} className={`${labelClass} mb-2`}>{t("countryCode")}</label>
            <select id={id("countryCode")} name="countryCode" value={fields.countryCode}
              onChange={event => onChange("countryCode", event.target.value)} disabled={disabled} className={inputClass}
              aria-required="true" aria-invalid={!!issues.countryCode} aria-describedby={describedBy("countryCode")}>
              <option value="">{t("countryPlaceholder")}</option>
              {countries.map(country => <option key={country.code} value={country.code}>{country.name}</option>)}
            </select>
            <p id={id("countryCode-help")} className={helpClass}>{t("countryHelp")}</p>
            {issue("countryCode")}
          </div>
          <div className="min-w-0">
            <label htmlFor={id("surface")} className={`${labelClass} mb-2`}>{t("surface")}</label>
            <select id={id("surface")} name="surface" value={fields.surface}
              onChange={event => onChange("surface", event.target.value)} disabled={disabled} className={inputClass}
              aria-required="true" aria-invalid={!!issues.surface} aria-describedby={describedBy("surface")}>
              <option value="">{t("surfacePlaceholder")}</option>
              <option value="products">{t("products")}</option>
              <option value="services">{t("services")}</option>
              <option value="jobs">{t("jobs")}</option>
            </select>
            <p id={id("surface-help")} className={helpClass}>{t("surfaceHelp")}</p>
            {issue("surface")}
          </div>
        </div>
        <fieldset disabled={disabled} className="mt-6 min-w-0 space-y-4">
          <legend className={labelClass}>{t("scope")}</legend>
          <div className="mt-3 flex flex-wrap gap-3">
            {(["country", "local"] as const).map(scope => <label key={scope} className={`inline-flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-bold ${fields.scope === scope ? "border-emerald-700 bg-emerald-50 text-emerald-950" : "border-neutral-300 bg-white"}`}>
              <input type="radio" name={`${prefix}-scope`} value={scope} checked={fields.scope === scope}
                onChange={() => onChange("scope", scope)} className="accent-emerald-700" />{t(scope === "local" ? "scopeLocal" : "scopeCountry")}
            </label>)}
          </div>
          {fields.scope === "local" ? <div className="min-w-0 space-y-5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
            <AdvertisingLocalPlace key={fields.countryCode} countryCode={fields.countryCode} centerId={fields.centerId}
              disabled={disabled} invalid={!!issues.centerId} onSelect={value => onChange("centerId", value)} />
            {issue("centerId")}
            <div>
              <label htmlFor={id("radiusKm")} className={labelClass}>{t("radius")}</label>
              <select id={id("radiusKm")} value={fields.radiusKm} onChange={event => onChange("radiusKm", event.target.value)} className={`${inputClass} mt-2`} aria-describedby={id("radius-help")}>
                {["10", "25", "50"].map(radius => <option key={radius} value={radius}>{t("radiusOption", {radius})}</option>)}
              </select>
              <p id={id("radius-help")} className={helpClass}>{t("radiusHelp")}</p>
            </div>
          </div> : <p className={helpClass}>{t("scopeCountryHelp")}</p>}
        </fieldset>
      </section>
    </div>
  );
}
