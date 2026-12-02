"use client";
import { getFieldLabel } from "../../../../lib/categoryFields";
import { listingDetailFields, listingDetailMaxLength } from "../../../entities/listing/model/listingDetailFields";
import type { ListingEditActor } from "../../../entities/listing/model/listingEditSnapshot";
import OfferLocationFields from "../../../shared/location/OfferLocationFields";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { listingDetailsMessages } from "../model/listingDetailsMessages";
import { useListingDetails } from "../model/useListingDetails";

export default function ManagedListingDetailsCard({actor, listingId, blocked}: {
  actor: ListingEditActor; listingId: string; blocked: boolean;
}) {
  const {language, t} = useV2Translation(listingDetailsMessages);
  const {session, state} = useListingDetails(actor, listingId);
  const draft = state?.draft, snapshot = state?.snapshot;
  const disabled = blocked || !session?.canEdit();
  const button = "rounded-full border border-neutral-300 px-5 py-3 font-bold disabled:opacity-40";
  return <section className="space-y-5 rounded-[30px] border bg-white p-6" aria-label={t("heading")}
    aria-busy={!!state && state.work !== "idle"}>
    <div><h2 className="text-2xl font-black">{t("heading")}</h2>
      <p className="mt-2 text-sm leading-6 text-neutral-600">{t("separate")}</p></div>
    {!state || state.work === "loading" ? <p role="status">{t("loading")}</p> : null}
    {draft && snapshot && session ? <>
      <fieldset disabled={disabled} className="space-y-4">
        <legend className="mb-4 text-lg font-bold">{t("details")}</legend>
        {listingDetailFields(snapshot.category_path).length === 0 ? <p>{t("noFields")}</p> :
          <div className="grid gap-4 sm:grid-cols-2">{listingDetailFields(snapshot.category_path).map(field =>
            <label key={field.key} className="block font-bold">{getFieldLabel(field.key, field.label, language)}
              <input className="mt-2 w-full rounded-xl border border-neutral-300 p-3 font-normal"
                value={draft.fields[field.key] ?? ""} maxLength={Math.max(listingDetailMaxLength(field.key), draft.fields[field.key]?.length ?? 0)}
                onChange={event => session.change({...draft, fields: {...draft.fields, [field.key]: event.target.value}})} />
            </label>)}</div>}
      </fieldset>
      <div className="space-y-3 border-t border-neutral-100 pt-5">
        <h3 className="text-lg font-bold">{t("location")}</h3>
        <p className="text-sm leading-6 text-neutral-600">{t("locationHelp")}</p>
        <OfferLocationFields kind="listing" actor={actor} draft={draft.location} disabled={disabled}
          invalid={state.problem === "selectionExpired" || draft.location.mode === "editing"}
          onChange={location => session.change({...draft, location})} />
      </div>
      {session.isDirty() ? <p className="text-sm font-bold">{t("unsaved")}</p> : null}
    </> : null}
    {state?.problem ? <p role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t(state.problem)}</p> : null}
    {state?.message ? <p role="status" aria-live="polite" className="text-sm font-semibold">{t(state.message)}</p> : null}
    <div className="flex flex-wrap gap-3">
      {draft ? <button type="button" className="rounded-full bg-black px-5 py-3 font-bold text-white disabled:opacity-40"
        disabled={blocked || !session?.canSave()} onClick={() => { if (!blocked) void session?.save(); }}>
        {t(state?.work === "saving" ? "saving" : "save")}</button> : null}
      <button type="button" className={button} disabled={blocked || !state?.ready || state.work !== "idle"}
        onClick={() => { if (!blocked) void (snapshot ? session?.reviewSaved() : session?.load()); }}>
        {t(state?.work === "reviewing" ? "reviewing" : snapshot ? "review" : "retry")}</button>
    </div>
    {state?.reviewed && session ? <div className="space-y-3 rounded-2xl border bg-neutral-50 p-4">
      <h3 className="font-bold">{t("reviewedTitle")}</h3>
      <dl className="grid gap-3 sm:grid-cols-2">{listingDetailFields(state.reviewed.category_path).map(field =>
        <div key={field.key}><dt className="text-sm text-neutral-600">{getFieldLabel(field.key, field.label, language)}</dt>
          <dd className="whitespace-pre-wrap break-words font-semibold">{state.reviewed!.fields[field.key] || t("empty")}</dd></div>)}</dl>
      <p>{[state.reviewed.city, state.reviewed.country].filter(Boolean).join(", ") || t("noLocation")}</p>
      <button type="button" className={button} disabled={disabled} onClick={() => { if (!blocked) session.useReviewed(); }}>{t("useReviewed")}</button>
    </div> : null}
  </section>;
}
