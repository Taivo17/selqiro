import { serviceTimingMessages } from "../../service-editor/model/serviceTimingMessages";

/** Shared units and bounded observations; horse click/readback boundaries have
 * their own descriptions. Existing service and ordinary reports stay intact. */
export const horseTimingMessages = {
  en: {
    ...serviceTimingMessages.en,
    start: "This horse listing publication", closed: "Publication ended",
    startHelp: "Elapsed time starts when you press Publish and includes capturing the form, preparing photos, saving recovery data and checking the saved horse listing. Earlier form filling and accepting the terms are excluded.",
    retention: "Download it before adding another horse listing or reloading this page if you want to keep it.",
    preparedHelp: "Photos prepared during this step are counted. The actual local preparation and codec calls are shown separately when available.",
    preparationHelp: "Counts are actual calls, including failed or unfinished attempts. Preparation includes reading headers, decoding and encoding, so these times must not be added together.",
    untrackedCount: "Not yet prepared: {count}",
    preparation: "Preparing photos", journal_store: "Saving recovery data", owner_read: "Checking the saved horse listing",
  },
  et: {
    ...serviceTimingMessages.et,
    start: "See hobusekuulutuse avaldamine", closed: "Avaldamine lõpetatud",
    startHelp: "Kogukestuse mõõtmine algab „Avalda” vajutamisel ning hõlmab vormi andmete fikseerimist, piltide ettevalmistust, taasteandmete salvestamist ja salvestatud hobusekuulutuse kontrolli. Varasem vormi täitmine ja tingimustega nõustumine ei kuulu kogukestusse.",
    retention: "Kui soovid raportit alles hoida, laadi see alla enne järgmise hobusekuulutuse lisamist või lehe taaslaadimist.",
    preparedHelp: "Loetakse selle etapi ajal ette valmistatud fotosid. Tegelikud kohaliku ettevalmistuse ja pilditöötluse käivitamised on võimalusel eraldi näidatud.",
    preparationHelp: "Loetakse tegelikke käivitamisi, ka ebaõnnestunud või pooleli jäänud katseid. Ettevalmistus hõlmab päiste lugemist, dekodeerimist ja kodeerimist, seega neid aegu ei tohi kokku liita.",
    untrackedCount: "Veel ette valmistamata: {count}",
    preparation: "Piltide ettevalmistus", journal_store: "Taasteandmete salvestamine", owner_read: "Salvestatud hobusekuulutuse kontroll",
  },
} as const;
