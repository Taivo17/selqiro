"use client";
import {localeForLanguage} from "../../../../lib/i18n/useTranslation";
import type {AdReview} from "../../../entities/advertising-review/model/protocol";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {advertisingReviewMessages} from "../model/messages";
import {advertisingAiMessages} from "../model/aiMessages";
import {reviewLanguageLabel} from "../model/reviewLanguages";

const reviewButtonBase = "inline-flex min-h-11 items-center justify-center rounded-full border px-5 py-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-600";
export const reviewButton = `${reviewButtonBase} border-neutral-300 bg-white text-neutral-950 enabled:hover:bg-neutral-50`;
export const primaryReviewButton = `${reviewButtonBase} border-emerald-700 bg-emerald-700 text-white enabled:hover:bg-emerald-800`;
export const reviewDate = (time: number, language: "en" | "et") => new Intl.DateTimeFormat(localeForLanguage(language), {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
}).format(new Date(time));

export default function ReviewStatus({review}: {review: AdReview}) {
  const {language, t} = useV2Translation(advertisingReviewMessages), {t: aiText} = useV2Translation(advertisingAiMessages);
  return <div className="min-w-0 space-y-3">
    <p className="font-bold text-neutral-950">{t(review.status)}</p>
    <p className="text-xs leading-5 text-neutral-500">{t("submittedAt", {time: reviewDate(review.submittedAt, language)})}</p>
    {review.status === "pending" ? <p className="text-sm leading-6 text-neutral-600">{t("pendingHelp")}</p> : null}
    {review.status === "approved" ? <p className="text-sm leading-6 text-neutral-600">{t("approvedHelp")}</p> : null}
    {review.reason ? <div className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4">
      <p className="text-sm font-bold">{t("reason")}</p>
      <p dir="auto" lang={review.reasonBundle?.targetLanguage} className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-700 [overflow-wrap:anywhere]">{review.reason}</p>
      {review.reasonBundle && review.reasonBundle.sourceLanguage !== review.reasonBundle.targetLanguage ? <details className="mt-3 min-w-0 border-t border-neutral-100 pt-3">
        <summary className="cursor-pointer text-xs font-bold text-neutral-600">{aiText("originalReason")} · {reviewLanguageLabel(review.reasonBundle.sourceLanguage)}</summary>
        <p dir="auto" lang={review.reasonBundle.sourceLanguage} className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-700 [overflow-wrap:anywhere]">{review.reasonBundle.sourceText}</p>
      </details> : null}
    </div> : null}
    {review.decidedAt !== null ? <p className="text-xs leading-5 text-neutral-500">{t("decidedAt", {time: reviewDate(review.decidedAt, language)})}</p> : null}
  </div>;
}
