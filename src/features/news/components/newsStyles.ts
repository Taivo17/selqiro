import type { NewsCollectionKind } from "../../../entities/news/model/protocol";
import { getOfferSectionClass, getOfferTheme } from "../../../shared/marketplace/offerTheme";
import { announcementSectionClass, announcementTheme } from "../../../shared/marketplace/announcementTheme";

// News uses the marketplace palette. Publisher identity keeps its own neutral frame.
const contentStyles = {
  listings: { section: getOfferSectionClass("listing"), theme: getOfferTheme("listing") },
  services: { section: getOfferSectionClass("service"), theme: getOfferTheme("service") },
  jobs: { section: getOfferSectionClass("job"), theme: getOfferTheme("job") },
  announcements: { section: announcementSectionClass, theme: announcementTheme },
} as const;

export function getNewsContentStyles(kind: NewsCollectionKind) {
  return contentStyles[kind];
}

export const newsButton = "inline-flex min-h-11 items-center justify-center rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-bold text-neutral-800 shadow-sm transition hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";
export const newsPrimaryButton = "inline-flex min-h-11 items-center justify-center rounded-full border border-emerald-700 bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";
export const newsLink = "font-bold text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700";
