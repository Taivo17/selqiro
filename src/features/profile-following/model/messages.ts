export const profileFollowingMessages = {
  en: {
    follow: "Follow", unfollow: "Stop following", saving: "Saving…", checking: "Checking…",
    followed: "You are following this profile.", unfollowed: "You have stopped following this profile.",
    readError: "The following status could not be checked. Please check again.",
    unknown: "The change could not be confirmed. Check the saved status before continuing.",
    conflict: "The following status changed elsewhere. Review the current status before making another change.",
    checked: "The current following status has been checked.",
    checkSaved: "Check saved status", retry: "Check again",
  },
  et: {
    follow: "Jälgi", unfollow: "Lõpeta jälgimine", saving: "Salvestan…", checking: "Kontrollin…",
    followed: "Jälgid nüüd seda profiili.", unfollowed: "Profiili jälgimine on lõpetatud.",
    readError: "Jälgimise seisu ei õnnestunud kontrollida. Palun kontrolli uuesti.",
    unknown: "Muudatuse tulemust ei õnnestunud kinnitada. Enne jätkamist kontrolli salvestatud seisu.",
    conflict: "Jälgimise seisu muudeti mujal. Vaata praegune seis enne uut muudatust üle.",
    checked: "Jälgimise praegune seis on kontrollitud.",
    checkSaved: "Kontrolli salvestatud seisu", retry: "Kontrolli uuesti",
  },
} as const;
export type ProfileFollowingMessage = keyof typeof profileFollowingMessages.en;
