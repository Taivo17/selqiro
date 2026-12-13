import { offerButtonLayout, type OfferTheme } from "./offerTheme";

/** Warm rose separates announcements from blue jobs; status colours stay independent. */
export const announcementTheme: OfferTheme = {
  surface: "bg-rose-50",
  border: "border-rose-200",
  sectionAccent: "before:bg-rose-500",
  text: "text-rose-950",
  badge: "border border-rose-200 bg-rose-50 text-rose-950",
  button: "border-rose-700 bg-rose-700 text-white hover:bg-rose-800 focus-visible:outline-rose-700",
  activeTab: "border-rose-300 bg-rose-100 text-rose-950 shadow-sm focus-visible:ring-rose-500/30",
  card: "border border-rose-200 bg-white text-neutral-800",
};

export const announcementSectionClass = `relative min-w-0 overflow-hidden rounded-[30px] border ${announcementTheme.border} ${announcementTheme.surface} shadow-sm before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1.5 ${announcementTheme.sectionAccent} before:content-['']`;

// Layout has no palette. Every button receives exactly one background and text colour.
export const announcementButton = `${offerButtonLayout} ${announcementTheme.button}`;
export const announcementSecondaryButton = `${offerButtonLayout} border-rose-300 bg-rose-100 text-rose-950 hover:bg-rose-200 focus-visible:outline-rose-700`;
export const announcementNeutralButton = `${offerButtonLayout} border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 focus-visible:outline-rose-700`;
export const announcementDestructiveButton = `${offerButtonLayout} border-red-300 bg-white text-red-800 hover:bg-red-50 focus-visible:outline-red-700`;
export const announcementCompactButton = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-neutral-300 bg-white px-3 py-2 text-xs font-bold text-neutral-800 transition hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:cursor-not-allowed disabled:opacity-50";
export const announcementLinkClass = "font-bold text-rose-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700";
export const announcementFieldFocusClass = "focus:outline-2 focus:outline-rose-700";
