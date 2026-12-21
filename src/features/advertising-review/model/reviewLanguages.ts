import type {AdReviewLanguage} from "../../../entities/advertising-review/model/protocol";

/** Names are native language labels; country targeting never selects a language. */
export const reviewLanguages: readonly Readonly<{value: AdReviewLanguage; label: string}>[] = Object.freeze([
  {value: "et", label: "Eesti"}, {value: "en", label: "English"}, {value: "fi", label: "Suomi"},
  {value: "ru", label: "Русский"}, {value: "de", label: "Deutsch"}, {value: "fr", label: "Français"},
  {value: "es", label: "Español"}, {value: "sv", label: "Svenska"}, {value: "lv", label: "Latviešu"},
  {value: "lt", label: "Lietuvių"}, {value: "pl", label: "Polski"}, {value: "it", label: "Italiano"},
]);
export const reviewLanguageLabel = (language: string) => reviewLanguages.find(item => item.value === language)?.label ?? language;
