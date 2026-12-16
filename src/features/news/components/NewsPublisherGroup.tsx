"use client";
import Link from "next/link";
import type { MouseEvent } from "react";
import type { NewsCollectionKind, NewsGroup } from "../../../entities/news/model/protocol";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { localeForLanguage } from "../../../../lib/i18n/useTranslation";
import ProfileAvatar from "../../../shared/profile-media/ProfileAvatar";
import PublicAnnouncementCard from "../../profile-announcements/components/PublicAnnouncementCard";
import NewsListingPreview, {newsListingHref} from "./NewsListingPreview";
import NewsServicePreview, {newsServiceHref} from "./NewsServicePreview";
import NewsJobPreview, {newsJobHref} from "./NewsJobPreview";
import NewsOfferSection from "./NewsOfferSection";
import { newsMessages } from "../model/newsMessages";
import { newsButton, newsLink } from "./newsStyles";
import styles from "./newsPublisherGroup.module.css";

export type NewsRemember = (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
export default function NewsPublisherGroup({group, ownIdentityId, disabled, remember, open}: {
  group: NewsGroup; ownIdentityId: string; disabled: boolean; remember: NewsRemember;
  open: (identityId: string, kind: NewsCollectionKind, element: HTMLElement) => void;
}) {
  const {language, t} = useV2Translation(newsMessages), author = group.publisher;
  const href = "/v2/profile/" + encodeURIComponent(author.slug);
  const date = new Intl.DateTimeFormat(localeForLanguage(language), {dateStyle: "medium", timeStyle: "short"}).format(new Date(group.anchor));
  return <section data-news-anchor={`publisher:${author.identityId}`} tabIndex={-1}
    className="min-w-0 rounded-[26px] border border-neutral-200 bg-white p-4 shadow-sm focus:outline-none sm:p-6">
    <header className="mb-5 flex min-w-0 items-center gap-3">
      <Link href={href} prefetch={false} onClick={event => remember(event, href)} aria-label={author.displayName} className="h-11 w-11 shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
        <ProfileAvatar url={author.avatarUrl} name={author.displayName} className="h-full w-full text-sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Link href={href} prefetch={false} onClick={event => remember(event, href)} className={`${newsLink} [overflow-wrap:anywhere]`}>{author.displayName}</Link>
          {author.identityId === ownIdentityId ? <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">{t("own")}</span> : null}
        </div>
        <time dateTime={group.anchor} className="mt-1 block text-xs text-neutral-500">{date}</time>
      </div>
    </header>
    {group.previews.length ? <NewsOfferSection kind="listings" author={author} hasMore={group.hasMoreListings} disabled={disabled} open={open}>
      {group.previews.map(item => <li key={`${item.contentType}:${item.id}`} className={styles.offerItem}>
        <NewsListingPreview item={item} onOpen={(event, card) => remember(event, newsListingHref(card))} />
      </li>)}
    </NewsOfferSection> : null}
    {group.services.length ? <NewsOfferSection kind="services" author={author} hasMore={group.hasMoreServices} disabled={disabled} open={open} className={group.previews.length ? "mt-4" : ""}>
      {group.services.map(item => <li key={item.id} className={styles.offerItem}>
        <NewsServicePreview item={item} onOpen={(event, card) => remember(event, newsServiceHref(card))} />
      </li>)}
    </NewsOfferSection> : null}
    {group.jobs.length ? <NewsOfferSection kind="jobs" author={author} hasMore={group.hasMoreJobs} disabled={disabled} open={open} className={group.previews.length || group.services.length ? "mt-4" : ""}>
      {group.jobs.map(item => <li key={item.content_id} className={styles.offerItem}>
        <NewsJobPreview item={item} onOpen={(event, card) => remember(event, newsJobHref(card))} />
      </li>)}
    </NewsOfferSection> : null}
    {group.announcement ? <div data-news-content="announcements" className={group.previews.length || group.services.length || group.jobs.length ? "mt-4" : ""}>
      <PublicAnnouncementCard variant="section" announcement={group.announcement} author={author} onAuthorOpen={remember} />
      {group.hasMoreAnnouncements ? <button type="button" disabled={disabled} className={`${newsButton} mt-4`}
        onClick={event => open(author.identityId, "announcements", event.currentTarget.closest<HTMLElement>("section[data-news-anchor]")!)}>{t("allAnnouncements")}</button> : null}
    </div> : null}
  </section>;
}
