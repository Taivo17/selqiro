import type {AdReviewAiReasonCode, AdReviewAiSourceLanguage} from "./protocol";
const templates: Readonly<Record<AdReviewAiSourceLanguage, Record<AdReviewAiReasonCode, string>>> = Object.freeze({
  et: {
    unreadable_text: "Reklaami oluline tekst ei ole piisavalt loetav. Palun suurenda teksti või laadi üles selgem reklaampilt ning saada reklaam uuesti kontrolli.",
    cropped_text: "Valitud pildipaigutuses jääb osa reklaami olulisest tekstist pildiraamist välja. Palun kohanda paigutust ja saada reklaam uuesti kontrolli.",
    political: "Reklaam sisaldab poliitilist reklaami, mis ei ole Selqiro praeguste reklaamireeglite järgi lubatud. Palun eemalda see sisu enne uuesti kontrolli saatmist.",
    violence: "Reklaam sisaldab vägivaldset sisu, mis ei ole Selqiro reklaamireeglite järgi lubatud. Palun eemalda see sisu enne uuesti kontrolli saatmist.",
    fraud_or_illegal: "Reklaami pakkumine või selle sõnastus vajab kontrollimist Selqiro eksitava ja ebaseadusliku sisu reegli alusel. Palun täpsusta märgitud pakkumist enne uuesti kontrolli saatmist.",
    weapons: "Relvade reklaam ei ole Selqiro praeguste reklaamireeglite järgi lubatud. Palun eemalda see pakkumine enne reklaami uuesti kontrolli saatmist.",
    gambling: "Hasartmängude reklaam ei ole Selqiro praeguste reklaamireeglite järgi lubatud. Palun eemalda see pakkumine enne reklaami uuesti kontrolli saatmist.",
    adult: "Täiskasvanusisu reklaam ei ole Selqiro praeguste reklaamireeglite järgi lubatud. Palun eemalda see sisu enne reklaami uuesti kontrolli saatmist.",
    high_risk_investment: "Kõrge riskiga investeerimispakkumiste reklaam ei ole Selqiro praeguste reklaamireeglite järgi lubatud. Palun eemalda see pakkumine enne reklaami uuesti kontrolli saatmist.",
    claim_needs_clarification: "Reklaami väide või pakkumise tingimused vajavad täpsustamist. Palun sõnasta pakkumine selgelt ja kontrollitavalt ning saada reklaam uuesti kontrolli.",
    other: "",
  },
  en: {
    unreadable_text: "Important text in the advertisement is not sufficiently readable. Please enlarge the text or upload a clearer image, then submit the advertisement for review again.",
    cropped_text: "The selected image placement cuts off some important advertisement text. Please adjust the placement and submit the advertisement for review again.",
    political: "The advertisement contains political advertising, which Selqiro's current advertising rules do not allow. Please remove this content before submitting it for review again.",
    violence: "The advertisement contains violent content, which Selqiro's advertising rules do not allow. Please remove this content before submitting it for review again.",
    fraud_or_illegal: "The offer or its wording needs review under Selqiro's rule on misleading and illegal content. Please clarify the identified offer before submitting it for review again.",
    weapons: "Weapons advertising is not allowed under Selqiro's current advertising rules. Please remove this offer before submitting the advertisement for review again.",
    gambling: "Gambling advertising is not allowed under Selqiro's current advertising rules. Please remove this offer before submitting the advertisement for review again.",
    adult: "Adult-content advertising is not allowed under Selqiro's current advertising rules. Please remove this content before submitting the advertisement for review again.",
    high_risk_investment: "Advertising high-risk investment offers is not allowed under Selqiro's current advertising rules. Please remove this offer before submitting the advertisement for review again.",
    claim_needs_clarification: "A claim or the terms of the offer need clarification. Please describe the offer clearly and verifiably, then submit the advertisement for review again.",
    other: "",
  },
});
export const adReviewReasonTemplate = (code: AdReviewAiReasonCode, language: AdReviewAiSourceLanguage): string => templates[language][code];
