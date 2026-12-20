"use client";
import Link from "next/link";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { localeForLanguage } from "../../../../lib/i18n/useTranslation";
import OwnerDeleteConfirmation from "../../my-area-management/components/OwnerDeleteConfirmation";
import { myAreaManagementMessages } from "../../my-area-management/model/myAreaManagementMessages";
import { announcementMessages } from "../model/messages";
import { useMyAreaAnnouncements } from "../model/useMyAreaAnnouncements";
import { announcementButton, announcementDestructiveButton, announcementNeutralButton, announcementSectionClass, announcementTheme } from "../../../shared/marketplace/announcementTheme";

const button = announcementNeutralButton;
export default function MyAreaAnnouncementsSection() {
  const {language, t} = useV2Translation(announcementMessages);
  const {t: management} = useV2Translation(myAreaManagementMessages);
  const list = useMyAreaAnnouncements();
  const removal = list.removal;
  return <section id="my-area-announcements" aria-busy={list.loading || list.deletionBusy} className={announcementSectionClass + " scroll-mt-28 p-6 sm:p-8"}>
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className={"text-2xl font-black " + announcementTheme.text}>{t("manage")}</h2><p className="mt-2 text-sm leading-6 text-neutral-600">{t("intro")}</p></div>
      <div className="flex flex-wrap gap-3">
        {list.expanded || list.canExpand ? <button type="button" className={button} disabled={list.deletionBusy} onClick={list.toggleExpanded}
          aria-expanded={list.expanded} aria-controls="my-area-announcement-items">{management(list.expanded ? "showLess" : "viewAll")}</button> : null}
        <Link href="/v2/my-area/announcements/new" className={announcementButton}>{t("add")}</Link>
      </div>
    </header>
    {removal.message && !removal.visible ? <div role="status" className="mt-4 text-sm leading-6">
      <p>{t(removal.message)}</p>
      {removal.phase === "uncertain" ? <button type="button" className={button + " mt-3"} disabled={!list.ready} onClick={list.checkDelete}>{management("checkOutcome")}</button> : null}
    </div> : null}
    {list.loading ? <p role="status" className="mt-5 text-sm text-neutral-600">{t("loading")}</p> : list.error ? <div role="alert" className="mt-5">
      <p className="text-sm text-neutral-600">{t("readError")}</p><button className={button + " mt-3"} type="button" onClick={list.retry}>{t("retry")}</button>
    </div> : list.anonymous ? <p className="mt-5 text-sm text-neutral-600">{t("signInHint")}</p> : list.page?.items.length === 0 ?
      <p className="mt-5 text-sm text-neutral-600">{t("empty")}</p> : <ul id="my-area-announcement-items" className="mt-5 space-y-3">
        {list.items.map(post => <li key={post.id} className={"flex min-w-0 flex-col items-stretch gap-4 rounded-[22px] p-4 sm:flex-row sm:items-center sm:justify-between " + announcementTheme.card}>
          <div className="min-w-0 sm:flex-1"><p className="line-clamp-2 whitespace-pre-line font-semibold [overflow-wrap:anywhere]">{post.text}</p>
            <p className="mt-2 text-xs text-neutral-500">{t(post.state)} · {new Intl.DateTimeFormat(localeForLanguage(language), {dateStyle: "medium", timeStyle: "short"}).format(new Date(post.firstPublishedAt ?? post.updatedAt))} · {t("photoCount", {count: post.photos.length})}</p>
          </div>
          <div className="flex min-w-0 flex-wrap gap-2 sm:shrink-0">
            <Link href={"/v2/my-area/announcements/" + post.id} className={button}>{t("edit")}</Link>
            <button type="button" className={announcementDestructiveButton} disabled={!list.canDelete} onClick={() => list.requestDelete(post)}>{management("delete")}</button>
          </div>
        </li>)}
      </ul>}
    {list.showPagination ? <nav aria-label={t("pages")} className="mt-5 flex justify-between gap-3">
      <button className={button} type="button" disabled={!list.canPrevious || list.deletionBusy} onClick={list.previous}>{t("previousPage")}</button>
      <button className={button} type="button" disabled={!list.canNext || list.deletionBusy} onClick={list.next}>{t("nextPage")}</button>
    </nav> : null}
    {removal.visible && removal.target ? <OwnerDeleteConfirmation title={removal.target.text} busy={removal.phase === "removing"}
      checking={removal.phase === "checking"} onCancel={list.cancelDelete} onConfirm={list.confirmDelete}
      confirmDisabled={!list.ready || removal.phase !== "confirming"}
      problem={!list.ready ? t("ownerPending") : removal.message ? t(removal.message) : null}
      onCheckOutcome={list.ready && (removal.phase === "uncertain" || removal.phase === "checking") ? list.checkDelete : undefined} /> : null}
  </section>;
}
