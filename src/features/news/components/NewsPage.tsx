"use client";
import Link from "next/link";
import { useRef } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { localeForLanguage } from "../../../../lib/i18n/useTranslation";
import { useNews } from "../model/useNews";
import { newsMessages } from "../model/newsMessages";
import { newsButton, newsLink, newsPrimaryButton } from "./newsStyles";
import NewsPublisherGroup from "./NewsPublisherGroup";
import NewsPublisherCollection from "./NewsPublisherCollection";

export default function NewsPage() {
  const {language, t} = useV2Translation(newsMessages), news = useNews(), {account, view} = news;
  const heading = useRef<HTMLHeadingElement>(null), page = view.page, busy = !!view.busy;
  async function navigate(action: () => Promise<void> | void | undefined) {
    await action(); heading.current?.focus({preventScroll: true});
    heading.current?.scrollIntoView({block: "start", behavior: "auto"});
  }
  const loading = account.loading || !!account.actor && ["idle", "loading"].includes(view.phase);
  const showError = !!account.error || view.phase === "error";
  const dates = page ? new Intl.DateTimeFormat(localeForLanguage(language), {day: "numeric", month: "short", year: "numeric"}) : null;
  const collection = view.collection;
  const hasPrevious = (collection ? view.previousCollectionCursors : view.previousGroupCursors).length > 0;
  const cursor = collection ? view.collectionCursor : view.groupCursor;
  const nextCursor = collection?.nextCursor ?? (!collection ? page?.nextCursor : null);
  return <div className="mx-auto min-w-0 max-w-[1120px] space-y-6">
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-4 rounded-[26px] border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="min-w-0"><h1 ref={heading} tabIndex={-1} className="scroll-mt-44 text-3xl font-black focus:outline-none">{t("news")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">{t("intro")}</p></div>
      {account.actor ? <Link href="/v2/my-area/announcements/new" className={newsPrimaryButton}>{t("newAnnouncement")}</Link> : null}
    </header>
    {account.anonymous ? <section className="rounded-[26px] border border-neutral-200 bg-white p-6">
      <h2 className="text-xl font-bold">{t("signIn")}</h2><p className="mt-2 text-neutral-600">{t("signInIntro")}</p>
      <Link href="/auth?next=%2Fv2%2Fnews" className={`${newsPrimaryButton} mt-5`}>{t("signIn")}</Link>
    </section> : loading ? <p role="status" className="p-6">{t("loading")}</p> : showError ? <section role="alert" className="rounded-2xl border border-neutral-200 bg-white p-5">
      <p>{account.error || t("error")}</p><button type="button" className={`${newsButton} mt-3`} onClick={account.error ? account.refresh : () => void news.retry()}>{t("retry")}</button>
    </section> : view.phase === "stale" ? <section role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <p>{t("stale")}</p><button type="button" className={`${newsButton} mt-3`} onClick={() => void navigate(news.refresh)}>{t("refresh")}</button>
    </section> : account.actor && page ? <>
      <section className="flex flex-wrap items-center justify-between gap-3" aria-label={t("period", {start: dates!.format(new Date(page.windowStart)), end: dates!.format(new Date(page.windowEnd))})}>
        <p className="text-sm font-bold text-neutral-700">{t("period", {start: dates!.format(new Date(page.windowStart)), end: dates!.format(new Date(page.windowEnd))})}</p>
        <div className="flex flex-wrap gap-2">
          {page.periodOffset > 0 ? <><button type="button" disabled={busy} className={newsButton} onClick={() => void navigate(() => news.changePeriod(page.periodOffset - 1))}>{t("newer")}</button>
            <button type="button" disabled={busy} className={newsButton} onClick={() => void navigate(news.refresh)}>{t("latest")}</button></> : null}
          {page.hasOlder ? <button type="button" disabled={busy} className={newsButton} onClick={() => void navigate(() => news.changePeriod(page.periodOffset + 1))}>{t("older")}</button> : null}
        </div>
      </section>
      {view.hasNew ? <aside role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <p className="font-bold text-emerald-950">{t("newAvailable")}</p><button type="button" disabled={busy} className={newsPrimaryButton} onClick={() => void navigate(news.refresh)}>{t("showNew")}</button>
      </aside> : <div className="flex flex-wrap items-center gap-3"><button type="button" disabled={busy || view.checking} className={newsButton} onClick={() => void news.checkNew()}>{t(view.checking ? "checking" : "checkNew")}</button>
        {view.checkError ? <p role="status" className="text-sm text-neutral-600">{t("checkError")}</p> : null}</div>}
      {!page.hasFollowedProfiles ? <p className="text-sm leading-6 text-neutral-600">{t("noFollows")} <Link href="/v2/products" className={newsLink}>{t("discover")}</Link></p> : null}
      {view.error ? <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><p>{t("error")}</p><button type="button" disabled={busy} className={`${newsButton} mt-3`} onClick={() => void news.retry()}>{t("retry")}</button></div> : null}
      <div aria-busy={busy} className="min-w-0 space-y-6">
        {collection ? <NewsPublisherCollection page={collection} disabled={busy} remember={news.remember} close={() => void news.closeCollection()} />
          : page.groups.length ? page.groups.map(group => <NewsPublisherGroup key={group.publisher.identityId} group={group}
            ownIdentityId={account.actor!.expectedIdentityId} disabled={busy} remember={news.remember}
            open={(identityId, kind, element) => void navigate(() => news.openCollection(identityId, kind, element))} />)
          : <p className="rounded-[26px] border border-neutral-200 bg-white p-6 text-neutral-600">{t("empty")}</p>}
      </div>
      {busy ? <p role="status" className="text-sm text-neutral-600">{t("loadingMore")}</p> : null}
      {hasPrevious || nextCursor || cursor ? <nav className="flex flex-wrap items-center justify-between gap-3" aria-label={t(collection?.kind ?? "news")}>
        <div className="flex flex-wrap gap-2">{cursor ? <button type="button" disabled={busy} className={newsButton} onClick={() => void navigate(() => news.previous(true))}>{t("firstPage")}</button> : null}
          {hasPrevious ? <button type="button" disabled={busy} className={newsButton} onClick={() => void navigate(() => news.previous())}>{t("previous")}</button> : null}</div>
        {nextCursor ? <button type="button" disabled={busy} className={newsButton} onClick={() => void navigate(news.next)}>{t("next")}</button> : null}
      </nav> : null}
    </> : null}
  </div>;
}
