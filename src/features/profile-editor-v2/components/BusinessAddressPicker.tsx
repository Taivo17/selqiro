"use client";
import { pointMapUrls } from "../../../entities/location/model/mapUrls";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { profileEditorV2Messages } from "../i18n/messages";
import { expectedProfileAddress } from "../model/profileLocation";
import { canFindBusinessAddress, type ProfileLocationSession, type ProfileLocationView } from "../model/profileLocationSession";

const buttonBase = "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-default disabled:opacity-50";
const button = `${buttonBase} border-neutral-300 bg-white text-neutral-900 hover:border-emerald-700`;
const primaryButton = `${buttonBase} border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800`;
type Props = {view: ProfileLocationView; session: ProfileLocationSession; disabled: boolean};

export default function BusinessAddressPicker({view, session, disabled}: Props) {
  const {t, language} = useV2Translation(profileEditorV2Messages);
  if (view.saved.identity_type !== "business") return null;
  const exact = view.draft.location_visibility === "exact", lookup = view.addressLookup;
  const selected = expectedProfileAddress(view.savedAddress, view.addressDraft);
  const preview = lookup.candidate?.point ?? selected;
  const map = exact && preview ? pointMapUrls(preview) : null;
  const canFind = canFindBusinessAddress(view), loading = lookup.status === "loading";
  const failure = lookup.error === "rateLimited" || lookup.error === "selectionExpired" || lookup.error === "unavailable"
    ? lookup.error : "addressPointError";
  return <section aria-labelledby="business-address-point-title" className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 sm:p-5">
    <h3 id="business-address-point-title" className="text-base font-bold">{t("addressPointTitle")}</h3>
    {!exact ? <p className="text-sm leading-6 text-neutral-600">{t(selected ? "addressPointRetained" : "addressPointNeedsExact")}</p> : <>
      <p className="text-sm leading-6 text-neutral-700">{t("addressPointHelp")}</p>
      {!canFind ? <p className="text-sm leading-6 text-neutral-600">{t("addressPointNeedsPlace")}</p> : null}
      <button type="button" onClick={() => void session.findAddress(language === "et" ? "et" : "en")}
        disabled={disabled || !canFind || loading} className={button}>
        {t(loading ? "addressPointFinding" : "addressPointFind")}
      </button>
      {loading ? <p role="status" className="text-sm text-neutral-600">{t("addressPointFinding")}</p> : null}
      {lookup.status === "empty" ? <p role="status" className="text-sm leading-6 text-neutral-700">{t("addressPointEmpty")}</p> : null}
      {lookup.status === "error" ? <p role="alert" className="text-sm leading-6 text-amber-900">{t(failure)}</p> : null}
      {lookup.suggestions.length ? <div>
        <p className="text-sm font-semibold">{t("addressPointResults")}</p>
        <ul className="mt-2 space-y-2">
          {lookup.suggestions.map(choice => <li key={choice.proof}
            className={`flex min-w-0 flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center ${lookup.candidate?.proof === choice.proof ? "border-emerald-700 bg-emerald-50" : "border-neutral-300 bg-white"}`}>
            <p className="min-w-0 flex-1 break-words text-sm leading-6 text-neutral-950">
              {choice.point.formatted_address}
            </p>
            <button type="button" disabled={disabled} aria-pressed={lookup.candidate?.proof === choice.proof}
              aria-label={`${t("addressPointShow")}: ${choice.point.formatted_address}`}
              onClick={() => session.previewAddress(choice.proof)}
              className={`${button} shrink-0 self-start sm:self-center`}>
              {t("addressPointShow")}
            </button>
          </li>)}
        </ul>
      </div> : null}
      {map && preview ? <div className="space-y-3">
        <p role="status" className="text-sm font-semibold">{t(lookup.candidate ? "addressPointPreview" : view.addressDraft.mode === "select" ? "addressPointSelected" : "addressPointSaved")}</p>
        <p className="break-words text-sm text-neutral-700">{preview.formatted_address}</p>
        <iframe title={t("addressPointMapTitle")} src={map.embed} loading="lazy" referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          className="h-64 w-full rounded-xl border border-neutral-300 bg-white"/>
        <div className="flex flex-wrap items-center gap-3">
          {lookup.candidate ? <button type="button" disabled={disabled} onClick={() => session.selectAddress()}
            className={primaryButton}>{t("addressPointUse")}</button> : null}
          <a href={map.larger} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-emerald-800 underline underline-offset-4">{t("addressPointLarger")}</a>
          {selected ? <button type="button" disabled={disabled} onClick={() => session.clearAddressPoint()} className={button}>{t("addressPointRemove")}</button> : null}
        </div>
        {lookup.candidate ? <p className="text-sm leading-5 text-neutral-600">{t("addressPointSpelling")}</p> : null}
      </div> : null}
      {view.addressDraft.mode === "clear" ? <p role="status" className="text-sm leading-6 text-neutral-700">{t("addressPointCleared")}</p> : null}
      <p className="text-xs leading-5 text-neutral-500">
        <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Geoapify</a>
        {" · "}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">© OpenStreetMap</a>
        <span className="sr-only">{t("addressPointProvider")}</span>
      </p>
    </>}
  </section>;
}
