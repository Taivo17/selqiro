"use client";
import Link from "next/link";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { useAdvertisingOwner } from "../model/useAdvertisingOwner";
import { advertisingDraftMessages } from "../model/messages";
import AdvertisingDraftEditor from "./AdvertisingDraftEditor";

export default function AdvertisingDraftPage() {
  const {t} = useV2Translation(advertisingDraftMessages);
  const context = useAdvertisingOwner();
  return <div className="min-w-0 space-y-5">
    <header className="max-w-3xl">
      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-emerald-700">{t("draftLabel")}</p>
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("pageTitle")}</h1>
      <p className="mt-3 text-base leading-7 text-neutral-600">{t("pageHelp")}</p>
      <p className="mt-3 text-sm leading-6 text-neutral-500">{t("stageHelp")}</p>
    </header>
    {context.anonymous ? <section className="rounded-3xl border border-neutral-200 bg-white p-6">
      <p className="text-neutral-600">{t("signInHelp")}</p>
      <Link href="/auth?next=%2Fv2%2Fmy-area%2Fadvertising" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-neutral-950 px-6 py-3 font-bold text-white">{t("signIn")}</Link>
    </section> : context.owner ? <>
      {!context.ready ? <p role="status" className="text-sm text-neutral-600">{context.error ? t("accountError") : t("checkingAccount")}</p> : null}
      {context.error ? <button type="button" onClick={context.refresh} className="min-h-11 rounded-full border border-neutral-300 bg-white px-5 text-sm font-bold">{t("retry")}</button> : null}
      <div hidden={!context.ready} inert={!context.ready}>
        <AdvertisingDraftEditor key={`${context.owner.key}:${context.owner.generation}`} owner={context.owner} lease={context.lease} ready={context.ready} />
      </div>
    </> : context.error ? <div role="alert" className="rounded-3xl bg-white p-6">
      <p>{t("accountError")}</p>
      <button type="button" onClick={context.refresh} className="mt-4 min-h-11 rounded-full border border-neutral-300 px-5 font-bold">{t("retry")}</button>
    </div> : <p role="status" className="rounded-3xl bg-white p-6">{t("checkingAccount")}</p>}
  </div>;
}
