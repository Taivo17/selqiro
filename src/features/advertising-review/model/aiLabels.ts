import type {AdReviewAiFinding, AdReviewAiReasonCode} from "../../../entities/advertising-review-ai/model/protocol";
import type {AdvertisingAiMessageKey} from "./aiMessages";
export const reviewReasonLabel: Readonly<Record<AdReviewAiReasonCode, AdvertisingAiMessageKey>> = Object.freeze({
  unreadable_text: "categoryUnreadable", cropped_text: "categoryCropped", claim_needs_clarification: "categoryClaim",
  political: "categoryPolitical", violence: "categoryViolence", fraud_or_illegal: "categoryFraud", weapons: "categoryWeapons",
  gambling: "categoryGambling", adult: "categoryAdult", high_risk_investment: "categoryInvestment", other: "categoryOther",
});
export const reviewViewLabel: Readonly<Record<AdReviewAiFinding["view"], AdvertisingAiMessageKey>> = Object.freeze({
  original: "viewOriginal", mobile_original: "viewMobileOriginal", desktop: "viewDesktop", mobile: "viewMobile", text: "viewText",
});
