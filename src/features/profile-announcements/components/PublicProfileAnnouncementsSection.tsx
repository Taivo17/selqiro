"use client";
import type { PublicProfile } from "../../../entities/profile/model/types";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { announcementMessages } from "../model/messages";
import { usePublicAnnouncements } from "../model/usePublicAnnouncements";
import PublicAnnouncementCard from "./PublicAnnouncementCard";
import { announcementNeutralButton, announcementSectionClass, announcementTheme } from "../../../shared/marketplace/announcementTheme";

const button = announcementNeutralButton;
export default function PublicProfileAnnouncementsSection({profile, expanded, onExpandedChange}: {
  profile: PublicProfile & {identityId: string}; expanded: boolean; onExpandedChange: (value: boolean) => void;
}) {
  const {t} = useV2Translation(announcementMessages);
  const view = usePublicAnnouncements(profile.identityId, expanded);
  if (!view.loading && !view.error && view.page?.items.length === 0 && view.index === 0) return null;
  return <section aria-busy={view.loading} className={announcementSectionClass + " p-5 sm:p-6"}>
    <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <h2 className={"text-2xl font-black " + announcementTheme.text}>{t("publicTitle")}</h2>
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
