"use client";
import Link from "next/link";
import type { NewsPublisherPage } from "../../../entities/news/model/protocol";
import type { PublicSearchCard } from "../../../entities/listing/model/publicSearchResponse";
import type { PublicAnnouncement } from "../../../entities/profile-announcement/model/protocol";
import PublicAnnouncementCard from "../../profile-announcements/components/PublicAnnouncementCard";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { newsMessages } from "../model/newsMessages";
import { newsButton, newsLink } from "./newsStyles";
import NewsListingPreview, {newsListingHref} from "./NewsListingPreview";
import type { NewsRemember } from "./NewsPublisherGroup";

export default function NewsPublisherCollection({page, disabled, remember, close}: {
  page: NewsPublisherPage; disabled: boolean; remember: NewsRemember; close: () => void;
}) {
  const {t} = useV2Translation(newsMessages), href = "/v2/profile/" + encodeURIComponent(page.publisher.slug);
  return <section className="min-w-0 rounded-[26px] border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0"><h2 className="text-xl font-black [overflow-wrap:anywhere]">{page.publisher.displayName} · {t(page.kind)}</h2>
        <Link href={href} prefetch={false} onClick={event => remember(event, href)} className={`${newsLink} mt-2 inline-flex min-h-11 items-center text-sm`}>{t("openProfile")}</Link></div>
      <button type="button" disabled={disabled} onClick={close} className={newsButton}>{t("backToGroups")}</button>
    </header>
    {page.items.length === 0 ? <p className="py-8 text-neutral-600">{t("collectionEmpty")}</p> : page.kind === "listings" ?
      <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {(page.items as readonly PublicSearchCard[]).map(item => <NewsListingPreview key={`${item.contentType}:${item.id}`} item={item} onOpen={(event, card) => remember(event, newsListingHref(card))} />)}
      </div> : <div className="space-y-5">
        {(page.items as readonly PublicAnnouncement[]).map(item => <div data-news-anchor={`announcement:${item.id}`} key={item.id}>
          <PublicAnnouncementCard announcement={item} author={page.publisher} onAuthorOpen={remember} />
        </div>)}
      </div>}
  </section>;
}
