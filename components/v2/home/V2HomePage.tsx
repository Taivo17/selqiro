"use client";

import Link from "next/link";
import { Suspense } from "react";
import HomeSearch from "../../../src/features/home-search/components/HomeSearch";
import { homeSearchMessages } from "../../../src/features/home-search/model/homeSearchMessages";
import { useV2Translation } from "../../../src/shared/i18n/V2LanguageProvider";
import { getOfferTheme, offerButtonLayout } from "../../../src/shared/marketplace/offerTheme";

const publishing = [
  {kind: "listing", title: "addListing", help: "listingHelp", href: "/v2/sell"},
  {kind: "service", title: "addService", help: "serviceHelp", href: "/v2/services/new"},
  {kind: "job", title: "addJob", help: "jobHelp", href: "/v2/my-area/jobs/new"},
] as const;

export default function V2HomePage() {
  const {t} = useV2Translation(homeSearchMessages);

  return <div className="min-w-0 space-y-6 sm:space-y-8">
    <section aria-labelledby="home-search-title" className="rounded-[30px] border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/60 p-4 shadow-sm sm:p-8 lg:p-10">
      <header className="mb-7 max-w-3xl sm:mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">{t("eyebrow")}</p>
        <h1 id="home-search-title" className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">{t("title")}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-neutral-600 sm:text-lg">{t("intro")}</p>
      </header>
      <Suspense fallback={<div role="status" className="min-h-80 rounded-3xl bg-white/80 p-6 text-neutral-600">{t("loading")}</div>}>
        <HomeSearch />
      </Suspense>
    </section>

    <section aria-labelledby="home-offer-title" className="rounded-[30px] border border-neutral-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="home-offer-title" className="text-2xl font-black tracking-tight">{t("offerTitle")}</h2>
          <p className="mt-2 text-sm leading-6 text-neutral-600">{t("offerHelp")}</p>
        </div>
        <Link href="/v2/my-area" className={`${offerButtonLayout} border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50 focus-visible:outline-neutral-700`}>{t("myArea")}</Link>
      </header>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {publishing.map(item => <article key={item.kind} className="flex min-w-0 flex-col items-start rounded-3xl border border-neutral-200 bg-[#fbfcfa] p-5">
          <p className="mb-5 flex-1 text-sm leading-6 text-neutral-600">{t(item.help)}</p>
          <Link href={item.href} className={`${offerButtonLayout} ${getOfferTheme(item.kind).button}`}>{t(item.title)}</Link>
        </article>)}
      </div>
    </section>
  </div>;
}
