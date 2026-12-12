"use client";
import type { PublicProfile } from "../../../entities/profile/model/types";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { announcementMessages } from "../model/messages";
import { usePublicAnnouncements } from "../model/usePublicAnnouncements";
import PublicAnnouncementCard from "./PublicAnnouncementCard";

const button = "min-h-11 rounded-full border border-emerald-200 bg-white px-5 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-40";
export default function PublicProfileAnnouncementsSection({profile, expanded, onExpandedChange}: {
  profile: PublicProfile & {identityId: string}; expanded: boolean; onExpandedChange: (value: boolean) => void;
}) {
  const {t} = useV2Translation(announcementMessages);
  const view = usePublicAnnouncements(profile.identityId, expanded);
  if (!view.loading && !view.error && view.page?.items.length === 0 && view.index === 0) return null;
  return <section aria-busy={view.loading} className="min-w-0 rounded-[30px] border border-emerald-100 bg-emerald-50/40 p-5 sm:p-6">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <h2 className="text-2xl font-black">{t("publicTitle")}</h2>
      {expanded || view.page?.nextCursor ? <button type="button" className={button} aria-expanded={expanded} onClick={() => onExpandedChange(!expanded)}>{t(expanded ? "viewLess" : "viewMore")}</button> : null}
    </header>
    {view.loading ? <p role="status" className="py-5 text-sm text-neutral-600">{t("loading")}</p> : view.error ?
      <div role="alert"><p className="text-sm text-neutral-600">{t("readError")}</p><button className={button + " mt-3"} type="button" onClick={view.retry}>{t("retry")}</button></div>
      : <div className="space-y-5">{view.page?.items.map(announcement => <PublicAnnouncementCard key={announcement.id} announcement={announcement} author={profile} />)}</div>}
    {expanded && !view.loading && !view.error && (view.index > 0 || view.page?.nextCursor) ? <nav className="mt-5 flex justify-between gap-3" aria-label={t("pages")}>
      <button type="button" className={button} disabled={view.index === 0} onClick={view.previous}>{t("previousPage")}</button>
      <button type="button" className={button} disabled={!view.page?.nextCursor} onClick={view.next}>{t("nextPage")}</button>
    </nav> : null}
  </section>;
}
