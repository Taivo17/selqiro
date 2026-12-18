"use client";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { featuredMessages } from "./featuredMessages";

export function FeaturedStar() {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"
    className="shrink-0 text-[#9A6700]">
    <path d="m12 2.5 2.94 5.96 6.58.96-4.76 4.64 1.12 6.56L12 17.52l-5.88 3.1 1.12-6.56-4.76-4.64 6.58-.96L12 2.5Z" />
  </svg>;
}

export default function FeaturedBadge() {
  const {t} = useV2Translation(featuredMessages);
  return <span data-featured-badge role="img" aria-label={t("badge")}
    className="pointer-events-none absolute right-5 top-5 z-10 inline-flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[#E6C777] bg-[#FFF6DA]">
    <FeaturedStar />
  </span>;
}
