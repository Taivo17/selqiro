"use client";
import { useEffect, useId, useRef } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { myAreaManagementMessages } from "../model/myAreaManagementMessages";

/** Presentation only. The caller owns the captured profile, revision and write. */
export default function OwnerDeleteConfirmation({title, busy, onCancel, onConfirm, problem, confirmDisabled = false,
  onCheckOutcome, checking = false}: {
  title: string; busy: boolean; onCancel: () => void; onConfirm: () => void;
  problem?: string | null; confirmDisabled?: boolean; onCheckOutcome?: () => void; checking?: boolean;
}) {
  const {t} = useV2Translation(myAreaManagementMessages), id = useId();
  const ref = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null);
  const waiting = busy || checking;
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.documentElement.style.overflow;
    dialog.showModal(); document.documentElement.style.overflow = "hidden";
    cancel.current?.focus({preventScroll: true});
    return () => {
      dialog.close(); document.documentElement.style.overflow = overflow;
      if (previous?.isConnected) previous.focus({preventScroll: true});
    };
  }, []);
  const button = "min-h-11 rounded-full border px-5 py-3 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50";
  return <dialog ref={ref} aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`} aria-busy={waiting}
    className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-6 text-neutral-950 shadow-xl backdrop:bg-black/35"
    onCancel={event => {event.preventDefault(); if (!waiting) onCancel();}}>
    <h3 id={`${id}-title`} className="text-xl font-black">{t("deleteConfirmation")}</h3>
    <p className="mt-3 line-clamp-4 whitespace-pre-line font-bold [overflow-wrap:anywhere]">{title}</p>
    <p id={`${id}-help`} className="mt-3 text-sm leading-6 text-neutral-700">{t("deleteHelp")}</p>
    {problem ? <p role="alert" className="mt-3 text-sm leading-6 text-neutral-700">{problem}</p> : null}
    <div className="mt-5 flex flex-col gap-3">
      {onCheckOutcome ? <button type="button" onClick={onCheckOutcome} disabled={waiting}
        className={button + " border-neutral-300 bg-white text-neutral-900"}>{t(checking ? "checking" : "checkOutcome")}</button> : null}
      <button type="button" onClick={onConfirm} disabled={waiting || confirmDisabled}
        className={button + " border-red-700 bg-red-700 text-white hover:bg-red-800"}>{t(busy ? "deleting" : "delete")}</button>
      <button ref={cancel} type="button" onClick={onCancel} disabled={waiting}
        className={button + " border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"}>{t("cancel")}</button>
    </div>
  </dialog>;
}
