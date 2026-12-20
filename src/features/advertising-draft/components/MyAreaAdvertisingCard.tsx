"use client";
import Link from "next/link";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { advertisingDraftMessages } from "../model/messages";

export default function MyAreaAdvertisingCard() {
  const {t} = useV2Translation(advertisingDraftMessages);
  return <section id="my-area-advertising" className="min-w-0 scroll-mt-28 rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-5">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-black">{t("entryTitle")}</h2>
        <p className="mt-2 text-sm leading-6 text-neutral-600">{t("entryHelp")}</p>
      </div>
      <Link href="/v2/my-area/advertising" className="inline-flex min-h-11 items-center justify-center rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-bold hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">{t("entryAction")}</Link>
    </div>
  </section>;
}
