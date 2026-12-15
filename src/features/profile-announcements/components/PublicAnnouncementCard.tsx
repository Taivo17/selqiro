"use client";
import Link from "next/link";
import type { MouseEvent } from "react";
import type { PublicAnnouncement } from "../../../entities/profile-announcement/model/protocol";
import { announcementPhotoUrl } from "../../../entities/profile-announcement/model/protocol";
import ProfileAvatar from "../../../shared/profile-media/ProfileAvatar";
import PublicPhotoGallery from "../../../shared/media/PublicPhotoGallery";
import AnnouncementText from "./AnnouncementText";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { localeForLanguage } from "../../../../lib/i18n/useTranslation";
import { announcementMessages } from "../model/messages";
import { announcementLinkClass, announcementSectionClass, announcementTheme } from "../../../shared/marketplace/announcementTheme";

export type AnnouncementAuthor = Readonly<{displayName: string; slug: string; avatarUrl: string | null}>;

/** The profile and News render the same public projection. Owner-only
 * controls and drafts do not enter this card. */
export default function PublicAnnouncementCard({announcement, author, onAuthorOpen, variant = "card"}: {announcement: PublicAnnouncement; author: AnnouncementAuthor;
  variant?: "card" | "section";
  onAuthorOpen?: (event: MouseEvent<HTMLAnchorElement>, href: string) => void}) {
  const {language, t} = useV2Translation(announcementMessages);
  const href = "/v2/profile/" + encodeURIComponent(author.slug);
  const date = new Intl.DateTimeFormat(localeForLanguage(language), {dateStyle: "medium", timeStyle: "short"}).format(new Date(announcement.firstPublishedAt));
  const frame = variant === "section" ? announcementSectionClass
    : `min-w-0 overflow-hidden rounded-[26px] border ${announcementTheme.border} bg-white shadow-sm`;
  return <article id={"announcement-" + announcement.id} className={`${frame} p-5 sm:p-6`}>
    <header className="mb-4 flex min-w-0 items-center gap-3">
      <Link href={href} onClick={event => onAuthorOpen?.(event, href)} className={`h-11 w-11 shrink-0 rounded-full ${announcementLinkClass}`} aria-label={author.displayName}>
        <ProfileAvatar url={author.avatarUrl} name={author.displayName} className="h-full w-full text-sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={href} onClick={event => onAuthorOpen?.(event, href)} className={`${announcementLinkClass} [overflow-wrap:anywhere]`}>{author.displayName}</Link>
        <time dateTime={announcement.firstPublishedAt} className="mt-1 block text-xs text-neutral-500">{date}</time>
      </div>
      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${announcementTheme.badge}`}>{t("announcements")}</span>
    </header>
    <AnnouncementText key={announcement.id} text={announcement.text} />
    {announcement.photos.length ? <PublicPhotoGallery layout="thumbnails" className="mt-5" title={t("announcements") + " · " + author.displayName}
      photos={announcement.photos.map(photo => {const url = announcementPhotoUrl(announcement.id, photo.id);
        return {id: photo.id, src: url + "?variant=card", thumbnailSrc: url + "?variant=thumbnail", fullSrc: url};})} /> : null}
  </article>;
}
