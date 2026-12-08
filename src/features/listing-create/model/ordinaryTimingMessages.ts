import { serviceTimingMessages } from "../../service-editor/model/serviceTimingMessages";

/** Shared numeric/preparation vocabulary; ordinary boundaries and states have
 * their own copy. Service labels and its downloaded format stay unchanged. */
export const ordinaryTimingMessages = {
  en: {
    ...serviceTimingMessages.en,
    start: "This listing publication", closed: "Publication ended",
    startHelp: "Elapsed time starts when you press Publish, including the local draft and policy checks. Earlier photo preparation and time spent filling in the form are outside this elapsed time.",
    retention: "Download it before adding another listing or reloading this page if you want to keep it.",
    policy: "Checking and accepting publication terms",
  },
  et: {
    ...serviceTimingMessages.et,
    start: "See kuulutuse avaldamine", closed: "Avaldamine lõpetatud",
    startHelp: "Kogukestuse mõõtmine algab „Avalda” vajutamisel ning hõlmab kohaliku mustandi salvestamist ja avaldamistingimuste kontrolli. Varasem piltide ettevalmistus ja vormi täitmise aeg ei kuulu kogukestusse.",
    retention: "Kui soovid raportit alles hoida, laadi see alla enne järgmise kuulutuse lisamist või lehe taaslaadimist.",
    policy: "Avaldamistingimuste kontroll ja nõustumine",
  },
} as const;
