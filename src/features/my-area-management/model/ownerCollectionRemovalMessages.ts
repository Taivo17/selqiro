export const ownerCollectionRemovalMessages = {
  en: {
    deleted: "The item has been deleted.",
    cleanupPending: "The item has been deleted. Final image removal has not yet been confirmed.",
    present: "The item is still present. Review it before confirming deletion again.",
    uncertain: "The deletion result could not be confirmed. Check the result before continuing.",
    prepareFailed: "The item has changed or could not be checked. Reload the list and try again.",
    reload: "Reload list", checkOutcome: "Check result", checking: "Checking…",
  },
  et: {
    deleted: "Sisu on kustutatud.",
    cleanupPending: "Sisu on kustutatud. Piltide lõplik eemaldamine pole veel kinnitatud.",
    present: "Sisu on endiselt alles. Vaata see üle enne kustutamise uuesti kinnitamist.",
    uncertain: "Kustutamise tulemust ei õnnestunud kinnitada. Enne jätkamist kontrolli tulemust.",
    prepareFailed: "Sisu on muutunud või seda ei saanud kontrollida. Laadi nimekiri uuesti ja proovi siis uuesti.",
    reload: "Laadi nimekiri uuesti", checkOutcome: "Kontrolli tulemust", checking: "Kontrollin…",
  },
} as const;
