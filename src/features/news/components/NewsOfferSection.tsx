"use client";
import type { ReactNode } from "react";
import type { NewsCollectionKind, NewsPublisher } from "../../../entities/news/model/protocol";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { newsMessages } from "../model/newsMessages";
import { revealNewsOfferInStrip } from "../model/newsOfferStrip";
import { getNewsContentStyles, newsButton } from "./newsStyles";
import styles from "./newsPublisherGroup.module.css";

export default function NewsOfferSection({kind, author, hasMore, disabled, open, children, className = ""}: {
  kind: "listings" | "services" | "jobs"; author: NewsPublisher; hasMore: boolean; disabled: boolean; children: ReactNode; className?: string;
  open: (identityId: string, kind: NewsCollectionKind, element: HTMLElement) => void;
}) {
  const {t} = useV2Translation(newsMessages), content = getNewsContentStyles(kind);
  return <div data-news-content={kind} className={`${content.section} p-3 pt-4 sm:p-4 ${className}`}>
    <h2 className={`mb-3 inline-flex rounded-full px-3 py-1 text-sm font-bold ${content.theme.badge}`}>{t(kind)}</h2>
    <ul data-news-offer-strip aria-label={`${author.displayName} · ${t(kind)}`} tabIndex={0}
      onFocusCapture={event => {
        if (event.target.matches(":focus-visible")) revealNewsOfferInStrip(event.target.closest<HTMLElement>("[data-news-anchor]"));
      }}
      className={`${styles.offerStrip} focus-visible:outline-2 focus-visible:outline-offset-2 ${kind === "jobs" ? "focus-visible:outline-blue-700" : kind === "services" ? "focus-visible:outline-teal-700" : "focus-visible:outline-amber-700"}`}>
      {children}
    </ul>
    {hasMore ? <button type="button" disabled={disabled} className={`${newsButton} mt-4`}
      onClick={event => open(author.identityId, kind, event.currentTarget.closest<HTMLElement>("section[data-news-anchor]")!)}>{t(kind === "jobs" ? "allJobs" : kind === "services" ? "allServices" : "allListings")}</button> : null}
  </div>;
}
