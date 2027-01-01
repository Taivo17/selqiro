"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { localeForLanguage } from "@/lib/i18n/useTranslation";
import { publicUiMessages } from "@/lib/i18n/catalogs/publicUi";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import ListingPrice from "../../../entities/listing/ui/ListingPrice";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { publicMediaVariant } from "../../../shared/media/publicMediaVariant";
import { PublicImageRetry } from "../../../shared/media/PublicImageStatus";
import { usePublicImage } from "../../../shared/media/usePublicImage";
import { useProviderControlRevision } from "../../../shared/provider-controls/useViewerReadScope";
import type { SavedItem } from "../api/savedListings";
import { savedPanelMessages } from "../model/panelMessages";
import { useSavedListings } from "../model/useSavedListings";

const savedId = "my-area-saved";
const refreshEvent = "selqiro:saved-refresh";
const button = "inline-flex min-h-11 items-center justify-center rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-bold text-neutral-800 hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50";

function openPanel() {
  const panel = document.getElementById(savedId);
  if (panel instanceof HTMLDetailsElement) panel.open = true;
}

export function SavedListingsLink({ className }: {className: string}) {
  const { t } = useV2Translation(savedPanelMessages);
  return <a href={`#${savedId}`} className={className} onClick={event => {
    // Following the same hash again does not fire hashchange.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (document.querySelector("#" + savedId + "[open]")) window.dispatchEvent(new Event(refreshEvent));
    else openPanel();
  }}>{t("nav")}</a>;
}

type Props = {actor: PublicationActor | null; loading: boolean; onRetry: () => void};

export default function SavedListingsPanel({actor, loading, onRetry}: Props) {
  const { t } = useV2Translation(savedPanelMessages);
  const revision = useProviderControlRevision("all");
  const [refresh, setRefresh] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [suspended, setSuspended] = useState(false);
  useEffect(() => {
    function showTarget() {
      if (window.location.hash === `#${savedId}`) {
        openPanel();
        document.getElementById(savedId)?.scrollIntoView({block: "start"});
      }
    }
    showTarget();
    // Drop the private page while hidden. Returning reads it again, including
    // after a mobile browser restores a page without a new window focus event.
    const hide = () => setSuspended(true);
    const resume = () => setSuspended(document.hidden);
    const reload = () => setRefresh(n => n + 1);
    window.addEventListener(refreshEvent, reload);
    window.addEventListener("hashchange", showTarget);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.removeEventListener(refreshEvent, reload);
      window.removeEventListener("hashchange", showTarget);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);

  return <details id={savedId} onToggle={event => setExpanded(event.currentTarget.open)}
    className="group min-w-0 scroll-mt-28 rounded-[30px] border border-black/5 bg-white px-5 shadow-sm sm:px-7">
    <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-2xl py-4 focus-visible:outline-2 focus-visible:outline-emerald-700 [&::-webkit-details-marker]:hidden">
      <svg aria-hidden="true" className="size-6 shrink-0 text-emerald-700" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 21 3.4 12.5C-2 6.7 5.2-1.6 12 5.2 18.8-1.6 26 6.7 20.6 12.5Z" />
      </svg>
      <h2 className="min-w-0 flex-1 text-lg font-black tracking-tight sm:text-xl">{t("title")}</h2>
      <svg aria-hidden="true" className="size-5 shrink-0 group-open:rotate-180" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m5 8 5 5 5-5" />
      </svg>
    </summary>
    {expanded && !suspended && <div className="pb-5">
      <p className="max-w-2xl text-sm leading-6 text-neutral-600">{t("help")}</p>
      {loading ? <p role="status" className="mt-4">{t("loading")}</p>
        : actor ? <SavedPage key={`${actor.userId}:${actor.identityId}:${revision}:${refresh}`} actor={actor} />
        : <ErrorNotice message="loadError" retry={onRetry} />}
    </div>}
  </details>;
}

function ErrorNotice({message, retry}: {message: "loadError" | "removeError"; retry: () => void}) {
  const { t } = useV2Translation(savedPanelMessages);
  return <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 p-4">
    <p role="alert" className="text-sm text-amber-950">{t(message)}</p>
    <button type="button" className={button} onClick={retry}>{t(message === "removeError" ? "check" : "retry")}</button>
  </div>;
}

function SavedPage({actor}: {actor: PublicationActor}) {
  const { t } = useV2Translation(savedPanelMessages);
  const page = useSavedListings(actor);
  const start = useRef<HTMLDivElement>(null);
  const paged = !!(page.previous || page.next);
  function go(change: () => void) {
    start.current?.focus({preventScroll: true});
    start.current?.scrollIntoView({block: "start"});
    change();
  }
  return <div ref={start} tabIndex={-1} aria-label={t("title")} role="group" className="mt-4 min-w-0 scroll-mt-28 outline-none">
    {page.loading ? <p role="status">{t("loading")}</p>
      : page.message === "removeError" || page.message === "loadError"
        ? <ErrorNotice message={page.message} retry={page.retry} />
        : <>
          <span role="status" className="sr-only">{page.message === "removed" && t("removed")}</span>
          {page.items.length ? <ul className="divide-y divide-neutral-100">
            {page.items.map(item => <SavedRow key={item.listing.id} item={item}
              removing={page.removing} remove={() => page.remove(item.listing.id)} />)}
          </ul> : <div className="rounded-2xl bg-neutral-50 p-4">
            <p className="text-sm leading-6 text-neutral-600">{t(paged ? "noMore" : "empty")}</p>
            {!paged && <Link className={`${button} mt-3`} href="/v2/products">{t("browse")}</Link>}
          </div>}
          {paged && <div className="mt-3 flex flex-wrap items-center gap-3">
            {page.previous && <button className={button} type="button" disabled={!!page.removing}
              onClick={() => go(page.previous!)}>{t("previous")}</button>}
            <span className="text-sm font-bold">{t("page", {number: page.number})}</span>
            {page.next && <button className={button} type="button" disabled={!!page.removing}
              onClick={() => go(page.next!)}>{t("next")}</button>}
          </div>}
        </>}
  </div>;
}

function SavedRow({item: {listing, expiresAt}, removing, remove}: {
  item: SavedItem; removing: string | null; remove: () => void;
}) {
  const { language, t } = useV2Translation(savedPanelMessages);
  const { t: publicText } = useV2Translation(publicUiMessages);
  const title = listing.title || publicText("untitled_listing");
  const source = listing.images[0]?.thumb_url || listing.imageUrl || listing.images[0]?.medium_url;
  const {ref: imageRef, key, src, failed, onLoad, onError, retry} = usePublicImage(publicMediaVariant(source, "thumbnail"), true);
  const date = new Date(expiresAt).toLocaleString(localeForLanguage(language), {dateStyle: "medium", timeStyle: "short"});
  return <li className="grid min-w-0 grid-cols-1 items-center gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
    <Link href={listing.href} prefetch={false}
      className="flex min-w-0 items-start gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:items-center sm:gap-4">
      <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-neutral-100 text-center text-xs text-neutral-600 sm:w-28">
        {source && !failed ? <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imageRef} key={key} src={src} alt="" decoding="async" referrerPolicy="no-referrer"
            onLoad={onLoad} onError={onError} className="h-full w-full object-cover object-[center_40%]" />
        </> : publicText("no_image")}
      </span>
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <h3 className="line-clamp-2 text-base font-bold hover:underline">{title}</h3>
        <ListingPrice price={listing} terms={listing.terms} labelClassName="text-lg" />
        <time dateTime={expiresAt} className="text-xs leading-5 text-neutral-600">{t("until", {date})}</time>
      </div>
    </Link>
    <div className="flex flex-wrap justify-end gap-2 sm:flex-col">
      {failed && <PublicImageRetry onRetry={retry} />}
      <button type="button" className={button} disabled={!!removing} aria-label={t("removeLabel", {title})}
        onClick={remove}>{t(removing === listing.id ? "removing" : "remove")}</button>
    </div>
  </li>;
}
