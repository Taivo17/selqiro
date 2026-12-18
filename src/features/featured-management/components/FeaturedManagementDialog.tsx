"use client";
import { useEffect, useId, useRef } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { localeForLanguage } from "../../../../lib/i18n/useTranslation";
import { featuredManagementMessages } from "../model/messages";
import type { FeaturedDialog, FeaturedManagementSession } from "../model/featuredManagementSession";
import { trapFeaturedDialogTab } from "../model/featuredDialogFocus";

const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Tallinn";
export function featuredDate(value: string, language: string) {
  return new Intl.DateTimeFormat(localeForLanguage(language), {dateStyle: "medium", timeStyle: "short", timeZone: zone()}).format(new Date(value));
}
const secondary = "min-h-11 rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:opacity-50";
const primary = "min-h-11 rounded-full bg-neutral-950 px-5 py-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:cursor-not-allowed disabled:opacity-40";

export default function FeaturedManagementDialog({session, dialog, publisherName}: {
  session: FeaturedManagementSession; dialog: FeaturedDialog; publisherName: string;
}) {
  const {language, t} = useV2Translation(featuredManagementMessages), id = useId();
  const element = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null);
  const waiting = dialog.phase === "saving" || dialog.phase === "checking", grant = dialog.action === "grant";
  const receipt = dialog.result?.receipt;
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousGroup = previous?.closest<HTMLElement>("[data-featured-control]");
    const overflow = document.documentElement.style.overflow;
    node.showModal(); document.documentElement.style.overflow = "hidden";
    cancel.current?.focus({preventScroll: true});
    return () => {
      node.close(); document.documentElement.style.overflow = overflow;
      if (previous?.isConnected) previous.focus({preventScroll: true});
      else if (previousGroup?.isConnected) {
        const replacement = previousGroup.querySelector<HTMLButtonElement>("button:not(:disabled)");
        (replacement ?? previousGroup).focus({preventScroll: true});
      }
    };
  }, []);
  useEffect(() => {
    const node = element.current, active = document.activeElement;
    if (node?.open && (!node.contains(active) || active instanceof HTMLElement && active.matches(":disabled"))) {
      (waiting ? node : cancel.current ?? node).focus({preventScroll: true});
    }
  }, [dialog.phase, waiting]);
  return <dialog ref={element} tabIndex={-1} aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`}
    className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-hidden rounded-3xl border border-neutral-200 bg-white p-0 text-neutral-950 shadow-xl backdrop:bg-black/40"
    onCancel={event => {event.preventDefault(); if (!waiting) session.close();}}
    onKeyDown={event => trapFeaturedDialogTab(event.currentTarget, event)}>
    <div className="flex max-h-[92dvh] min-w-0 flex-col">
      <header className="shrink-0 border-b border-neutral-100 px-5 py-4 sm:px-6">
        <p className="mb-2 inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">{t("freeTest")}</p>
        <h2 id={`${id}-title`} className="text-xl font-black sm:text-2xl">{t(grant ? "title" : "stopTitle")}</h2>
      </header>
      <div className="min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
        <div className="rounded-2xl bg-neutral-50 p-4">
          <p className="break-words text-base font-bold">{dialog.offer.title || t("selectedOffer")}</p>
          <p className="mt-1 break-words text-sm text-neutral-600">{t("publisher")}: {publisherName}</p>
        </div>
        <p id={`${id}-help`} className="text-sm leading-6 text-neutral-600">{t(grant ? "help" : "stopHelp")}</p>
        {grant && dialog.phase === "choose" ? <>
          <p className="text-sm leading-6">{t("freeHelp")}</p>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">{t("period")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {([1, 3, 7] as const).map(days => <label key={days}
                className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-2 py-3 text-sm font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-amber-700 ${dialog.period?.days === days ? "border-amber-500 bg-amber-50" : "border-neutral-200"}`}>
                <input type="radio" name={`${id}-period`} value={days} checked={dialog.period?.days === days}
                  onChange={() => session.choosePeriod(days)} className="size-4 shrink-0 accent-amber-600" />
                {t(days === 1 ? "oneDay" : days === 3 ? "threeDays" : "sevenDays")}
              </label>)}
            </div>
          </fieldset>
          {dialog.period ? <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm" data-featured-period>
            <p><strong>{t("startsNow")}:</strong> {featuredDate(dialog.period.startsAt, language)}</p>
            <p><strong>{t("ends")}:</strong> {featuredDate(dialog.period.endsAt, language)}</p>
            <p className="text-xs text-neutral-600">{t("timeZone", {zone: zone()})}</p>
          </div> : null}
        </> : null}
        {!grant && dialog.item?.endsAt ? <p className="text-sm font-semibold text-amber-900">{t("activeUntil", {date: featuredDate(dialog.item.endsAt, language)})}</p> : null}
        {!grant && !!dialog.item?.otherEntitlementCount ? <p className="text-sm leading-6 text-neutral-600">{t("morePeriods")}</p> : null}
        {waiting ? <p role="status" aria-live="polite" className="rounded-2xl bg-neutral-50 p-4 text-sm font-semibold">{t(dialog.phase === "checking" ? "checking" : grant ? "saving" : "stopping")}</p> : null}
        {dialog.notice ? <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6">{t(dialog.notice)}</p> : null}
        {dialog.phase === "success" && receipt ? <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6">
          <p className="font-bold">{t(!grant ? "stopped" : receipt.state === "expired" || receipt.state === "revoked" ? "finishedDuringCheck" : receipt.state === "scheduled" ? "scheduledSuccess" : "success")}</p>
          {grant && (receipt.state === "active" || receipt.state === "scheduled") ? <p>{receipt.state === "scheduled"
            ? t("scheduled", {start: featuredDate(receipt.startsAt, language), end: featuredDate(receipt.endsAt, language)})
            : t("activeUntil", {date: featuredDate(receipt.endsAt, language)})}</p> : null}
        </div> : null}
      </div>
      <footer className="grid shrink-0 gap-2 border-t border-neutral-100 bg-white px-5 py-4 sm:grid-cols-2 sm:px-6" style={{paddingBottom: "max(1rem, env(safe-area-inset-bottom))"}}>
        <button ref={cancel} type="button" className={secondary} disabled={waiting} onClick={session.close}>{t(dialog.phase === "choose" ? "cancel" : "close")}</button>
        {dialog.phase === "choose" ? <button type="button" className={primary} disabled={grant && !dialog.period}
          onClick={() => void session.confirm()}>{t(grant ? "confirm" : "stopConfirm")}</button>
          : dialog.phase === "unknown" ? <button type="button" className={primary} onClick={() => void session.check()}>{t("check")}</button>
          : dialog.phase === "error" ? <button type="button" className={primary} onClick={() => {session.close(); void session.refresh();}}>{t("refreshStatus")}</button> : null}
      </footer>
    </div>
  </dialog>;
}
