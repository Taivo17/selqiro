"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { localeForLanguage } from "../../../../lib/i18n/useTranslation";
import type { AnnouncementCursor, OwnerAnnouncementPage } from "../../../entities/profile-announcement/model/protocol";
import { useAnnouncementOwner } from "../model/useAnnouncementOwner";
import { announcementMessages } from "../model/messages";
import { announcementClient } from "../api/announcementClient";
import { announcementCursorKey, nextAnnouncementCursors } from "../model/pagination";

const button = "inline-flex min-h-11 items-center justify-center rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-bold hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-40";
export default function MyAreaAnnouncementsSection() {
  const {language, t} = useV2Translation(announcementMessages);
  const context = useAnnouncementOwner(), scope = context.owner ? context.owner.key + ":" + context.owner.generation : "none";
  const [position, setPosition] = useState<{scope: string; cursors: readonly (AnnouncementCursor | null)[]; index: number}>({scope, cursors: [null], index: 0});
  const current = position.scope === scope ? position : {scope, cursors: [null], index: 0};
  const [attempt, setAttempt] = useState(0);
  const cursor = current.cursors[current.index], key = scope + ":" + announcementCursorKey(cursor) + ":" + context.actor?.generation + ":" + attempt;
  const [result, setResult] = useState<{key: string; page: OwnerAnnouncementPage | null; error: boolean}>({key: "", page: null, error: false});
  useEffect(() => {
    const actor = context.actor, owner = context.owner;
    if (!actor || !owner || !context.ready) return;
    let active = true;
    void announcementClient.list(actor, cursor).then(page => {
      if (active && !actor.signal.aborted && context.lease.current(owner)) setResult({key, page, error: false});
    }).catch(() => {if (active && !actor.signal.aborted) setResult({key, page: null, error: true});});
    return () => {active = false;};
  }, [context.actor, context.owner, context.ready, context.lease, key, cursor, attempt]);
  const page = context.ready && result.key === key ? result.page : null;
  const error = !!context.error || (context.ready && result.key === key && result.error);
  const loading = !error && !context.anonymous && (!context.ready || result.key !== key || !result.page);
  return <section id="my-area-announcements" aria-busy={loading} className="min-w-0 scroll-mt-28 rounded-[30px] border border-neutral-200 bg-white p-6 sm:p-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-2xl font-black">{t("manage")}</h2><p className="mt-2 text-sm leading-6 text-neutral-600">{t("intro")}</p></div>
      <Link href="/v2/my-area/announcements/new" className={button}>{t("add")}</Link>
    </header>
    {loading ? <p role="status" className="mt-5 text-sm text-neutral-600">{t("loading")}</p> : error ? <div role="alert" className="mt-5">
      <p className="text-sm text-neutral-600">{t("readError")}</p><button className={button + " mt-3"} type="button" onClick={() => context.error ? context.refresh() : setAttempt(value => value + 1)}>{t("retry")}</button>
    </div> : context.anonymous ? <p className="mt-5 text-sm text-neutral-600">{t("signInHint")}</p> : page?.items.length === 0 ?
      <p className="mt-5 text-sm text-neutral-600">{t("empty")}</p> : <ul className="mt-5 divide-y divide-neutral-100">
        {page?.items.map(post => <li key={post.id} className="flex min-w-0 flex-wrap items-center justify-between gap-4 py-4">
          <div className="min-w-0 flex-1"><p className="line-clamp-2 whitespace-pre-line font-semibold [overflow-wrap:anywhere]">{post.text}</p>
            <p className="mt-2 text-xs text-neutral-500">{t(post.state)} · {new Intl.DateTimeFormat(localeForLanguage(language), {dateStyle: "medium", timeStyle: "short"}).format(new Date(post.firstPublishedAt ?? post.updatedAt))} · {t("photoCount", {count: post.photos.length})}</p>
          </div><Link href={"/v2/my-area/announcements/" + post.id} className={button}>{t("edit")}</Link>
        </li>)}
      </ul>}
    {!loading && !error && (current.index > 0 || page?.nextCursor) ? <nav aria-label={t("pages")} className="mt-5 flex justify-between gap-3">
      <button className={button} type="button" disabled={current.index === 0} onClick={() => setPosition({...current, index: current.index - 1})}>{t("previousPage")}</button>
      <button className={button} type="button" disabled={!page?.nextCursor} onClick={() => {const cursors = nextAnnouncementCursors(current.cursors, current.index, page?.nextCursor ?? null); if (cursors) setPosition({scope, cursors, index: current.index + 1});}}>{t("nextPage")}</button>
    </nav> : null}
  </section>;
}
