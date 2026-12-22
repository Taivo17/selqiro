"use client";
import {useId} from "react";
import {validAdReviewReason, type AdReview} from "../../../entities/advertising-review/model/protocol";
import {AD_REVIEW_AI_REASON_CODES, type AdReviewAiReasonCode} from "../../../entities/advertising-review-ai/model/protocol";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import type {AdminAdvertisingReviewSession} from "../model/adminSession";
import type {AdvertisingReviewAiClient} from "../model/aiClient";
import type {ReviewInvalidation} from "../model/client";
import {advertisingAiMessages} from "../model/aiMessages";
import {reviewReasonLabel} from "../model/aiLabels";
import {advertisingReviewMessages} from "../model/messages";
import {reviewLanguageLabel} from "../model/reviewLanguages";
import {useReviewReason} from "../model/useReviewAssistance";
import {primaryReviewButton, reviewButton} from "./ReviewStatus";

type Props = Readonly<{review: AdReview; owner: AdvertisingDraftOwner; lease: AdvertisingDraftOwnerLease;
  ready: boolean; client: AdvertisingReviewAiClient; session: AdminAdvertisingReviewSession; decisionReady: boolean; imageReady: boolean;
  onInvalidated?: (failure: ReviewInvalidation) => void}>;
const inputStyle = "mt-2 min-h-11 w-full min-w-0 rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-950 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 disabled:bg-neutral-100 disabled:text-neutral-600";
export default function AdvertisingReviewReasonEditor(props: Props) {
  const {language, t} = useV2Translation(advertisingReviewMessages), {t: aiText} = useV2Translation(advertisingAiMessages);
  const id = useId(), binding = useReviewReason({...props, language}), state = binding?.state;
  const targetLanguage = props.review.communicationLanguage ?? null;
  const needsTranslation = !!targetLanguage && state?.sourceLanguage !== targetLanguage;
  const sourceValid = !!state && validAdReviewReason(state.sourceText.trim());
  const decision = binding?.session.getDecision() ?? null;
  const generating = !!state && state.phase !== "ready";
  const sourceDisabled = !props.decisionReady || !binding;
  return <form className="min-w-0 border-t border-neutral-100 pt-5" onSubmit={event => event.preventDefault()} aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`} className="text-lg font-black">{t("decisionTitle")}</h3>
    <p className="mt-2 text-sm leading-6 text-neutral-600">{t("decisionHelp")}</p>
    <p className="mt-3 text-sm leading-6 text-neutral-600">{t("rules")}</p>
    <p id={`${id}-help`} className="mt-3 text-sm leading-6 text-neutral-700">{t("decisionReasonHelp")}</p>
    <div className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2">
      <div className="min-w-0"><label htmlFor={`${id}-category`} className="block text-sm font-bold">{aiText("reasonCategory")}</label>
        <select id={`${id}-category`} className={inputStyle} value={state?.reasonCode ?? "other"} disabled={sourceDisabled}
          onChange={event => binding?.session.setCategory(event.target.value as AdReviewAiReasonCode)}>
          {AD_REVIEW_AI_REASON_CODES.map(code => <option key={code} value={code}>{aiText(reviewReasonLabel[code])}</option>)}
        </select></div>
      <div className="min-w-0"><label htmlFor={`${id}-source-language`} className="block text-sm font-bold">{aiText("reasonSourceLanguage")}</label>
        <select id={`${id}-source-language`} className={inputStyle} value={state?.sourceLanguage ?? language} disabled={sourceDisabled}
          onChange={event => binding?.session.setSourceLanguage(event.target.value as "et" | "en")}>
          <option value="et">Eesti</option><option value="en">English</option>
        </select></div>
    </div>
    {state?.reasonCode !== "other" ? <button type="button" className={`${reviewButton} mt-3`} disabled={sourceDisabled}
      onClick={() => binding?.session.useTemplate()}>{aiText("reasonTemplate")}</button> : null}
    <label htmlFor={`${id}-source`} className="mt-5 block text-sm font-bold">{t("decisionReason")}</label>
    <textarea id={`${id}-source`} value={state?.sourceText ?? ""} onChange={event => binding?.session.setSource(event.target.value)} maxLength={1000} rows={4}
      disabled={sourceDisabled} aria-describedby={`${id}-help ${id}-source-help`} lang={state?.sourceLanguage ?? language}
      className={`${inputStyle} resize-y`} />
    <p id={`${id}-source-help`} className="mt-2 text-xs leading-5 text-neutral-600">{aiText("reasonSourceHelp")}</p>
    {!targetLanguage ? <p className="mt-3 text-sm leading-6 text-neutral-700">{aiText("reasonLegacyHelp")}</p>
      : <p className="mt-3 text-sm leading-6 text-neutral-700">{aiText("reasonTarget")}: <strong>{reviewLanguageLabel(targetLanguage)}</strong></p>}
    {needsTranslation ? <div className="mt-4 min-w-0 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
      <button type="button" className={reviewButton} disabled={sourceDisabled || generating || !sourceValid && !state?.pending}
        onClick={() => void (state?.pending ? binding?.session.check() : binding?.session.compose())}>
        {aiText(generating ? state?.phase === "checking" ? "reasonCheck" : "reasonTranslating" : state?.pending ? "reasonCheck" : "reasonTranslate")}
      </button>
      <label htmlFor={`${id}-outgoing`} className="mt-4 block text-sm font-bold">{aiText("outgoingReason")} · {reviewLanguageLabel(targetLanguage!)}</label>
      <p className="mt-1 text-xs leading-5 text-neutral-600">{aiText("reasonManualTranslation")}</p>
      <textarea id={`${id}-outgoing`} value={state?.outgoingText ?? ""} onChange={event => binding?.session.setOutgoing(event.target.value)}
        rows={4} maxLength={1000} lang={targetLanguage!} dir="auto" disabled={sourceDisabled || !sourceValid}
        aria-describedby={`${id}-translation-help`} className={`${inputStyle} resize-y`} />
      {state?.origin === "ai" ? <p className="mt-2 text-xs font-bold text-neutral-600">{aiText("reasonTranslation")}</p> : null}
      <p id={`${id}-translation-help`} className="mt-2 text-xs leading-5 text-neutral-600">{aiText("reasonTranslationHelp")}</p>
      {state?.outgoingText.trim() ? <label className="mt-4 flex min-w-0 items-start gap-3 text-sm leading-6 text-neutral-800">
        <input type="checkbox" checked={state.confirmed} disabled={sourceDisabled || !sourceValid || !validAdReviewReason(state.outgoingText.trim())}
          onChange={event => binding?.session.confirm(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-emerald-700" />
        <span className="min-w-0">{aiText("reasonConfirm")}</span>
      </label> : null}
    </div> : sourceValid ? <div className="mt-4 min-w-0 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
      <p className="text-sm font-bold">{aiText("outgoingReason")}</p>
      <p dir="auto" lang={targetLanguage ?? undefined} className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-800 [overflow-wrap:anywhere]">{state?.sourceText.trim()}</p>
    </div> : null}
    {state?.error ? <p role="status" className="mt-3 text-sm leading-6 text-amber-950">{aiText(state.error)}</p> : null}
    <p id={`${id}-decision-help`} role="status" className="mt-3 text-sm leading-6 text-neutral-700">{!sourceValid ? t("decisionReasonRequired")
      : needsTranslation && !decision ? aiText("reasonTranslationRequired") : null}</p>
    <div className="mt-4 flex flex-wrap gap-3">
      <button type="button" className={primaryReviewButton} aria-describedby={`${id}-help`} disabled={!props.decisionReady || !props.imageReady}
        onClick={() => void props.session.decide("approved", "", props.imageReady, null)}>{t("approve")}</button>
      <button type="button" className={reviewButton} aria-describedby={`${id}-help ${id}-decision-help`} disabled={!props.decisionReady || !decision}
        onClick={() => {const current = binding?.session.getDecision(); if (current) void props.session.decide("needs_changes", current.reason, props.imageReady, current.reasonBundle);}}>{t("requestChanges")}</button>
    </div>
  </form>;
}
