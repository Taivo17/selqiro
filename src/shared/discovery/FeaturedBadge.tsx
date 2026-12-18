"use client";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { getOfferTheme } from "../marketplace/offerTheme";
import { featuredMessages } from "./featuredMessages";

export default function FeaturedBadge({kind}: {kind: "listing" | "service" | "job"}) {
  const {t} = useV2Translation(featuredMessages);
  return <span data-featured-badge className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${getOfferTheme(kind).badge}`}>
    <span aria-hidden="true">★</span>{t("badge")}
  </span>;
}
