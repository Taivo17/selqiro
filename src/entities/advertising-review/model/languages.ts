import {adDraftFail, adDraftRecord, type AdDraftErrorCode} from "../../advertising-draft/model/protocol";

export const AD_REVIEW_LANGUAGES = Object.freeze(["et", "en", "fi", "ru", "de", "fr", "es", "sv", "lv", "lt", "pl", "it"] as const);
export type AdReviewLanguage = typeof AD_REVIEW_LANGUAGES[number];
export type AdReviewReasonBundle = Readonly<{sourceText: string; sourceLanguage: AdReviewLanguage;
  translatedText: string; targetLanguage: AdReviewLanguage}>;
export const isAdReviewLanguage = (value: unknown): value is AdReviewLanguage => typeof value === "string"
  && (AD_REVIEW_LANGUAGES as readonly string[]).includes(value);
const text = (value: unknown): value is string => typeof value === "string" && value === value.trim()
  && value.length >= 10 && value.length <= 1000 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
export function parseAdReviewReasonBundle(value: unknown, code: AdDraftErrorCode = "input"): AdReviewReasonBundle | null {
  if (value === null) return null;
  const r = adDraftRecord(value, ["sourceText", "sourceLanguage", "translatedText", "targetLanguage"], code);
  if (!text(r.sourceText) || !text(r.translatedText) || !isAdReviewLanguage(r.sourceLanguage)
    || !isAdReviewLanguage(r.targetLanguage)) return adDraftFail(code);
  return Object.freeze({sourceText: r.sourceText, sourceLanguage: r.sourceLanguage,
    translatedText: r.translatedText, targetLanguage: r.targetLanguage});
}
