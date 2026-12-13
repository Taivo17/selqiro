export const ownerListingDeletionMessages = {
  en: {
    deleted: "The listing has been deleted.",
    cleanupPending: "The listing has been deleted. Final image removal has not yet been confirmed.",
    present: "The listing is still present. No new deletion was sent. You can check the item and confirm deletion again.",
    uncertain: "The deletion result could not be confirmed. Check the result before continuing; the deletion will not be sent again automatically.",
    prepareFailed: "Deletion could not be prepared. No deletion was sent. Reload the list and check the item.",
  },
  et: {
    deleted: "Kuulutus on kustutatud.",
    cleanupPending: "Kuulutus on kustutatud. Piltide lõplik eemaldamine pole veel kinnitatud.",
    present: "Kuulutus on endiselt alles. Uut kustutamist ei saadetud. Võid kuulutuse üle vaadata ja kustutamise uuesti kinnitada.",
    uncertain: "Kustutamise tulemust ei õnnestunud kinnitada. Enne jätkamist kontrolli tulemust; kustutamist automaatselt ei korrata.",
    prepareFailed: "Kustutamist ei saanud ette valmistada. Kustutamist ei saadetud. Laadi loend uuesti ja kontrolli kuulutust.",
  },
} as const;
