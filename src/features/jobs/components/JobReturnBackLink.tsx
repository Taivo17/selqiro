"use client";
import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { getCatalogTranslation } from "../../../../lib/i18n/useTranslation";
import { jobMessages } from "../model/jobMessages";
import { newsMessages } from "../../news/model/newsMessages";
import { prepareNewsReturn, readNewsDetailReturn, type NewsReturnContext } from "../../news/model/newsReturnContext";
import { featuredMessages } from "../../../shared/discovery/featuredMessages";
import { readFeaturedDetailReturn, prepareFeaturedSourceReturn } from "../../../shared/discovery/featuredDiscoveryReturn";
import { useFeaturedDetailReturn } from "../../../shared/discovery/useFeaturedDetailReturn";

export default function JobReturnBackLink({jobId}: {jobId: string}) {
  const {language, t} = useV2Translation(jobMessages);
  const featured = useFeaturedDetailReturn(jobId);
  const [saved, setSaved] = useState<{id: string; context: NewsReturnContext | null} | null>(null);
  useEffect(() => {
    const read = () => setSaved({id: jobId, context: readNewsDetailReturn(jobId)});
    read(); window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [jobId]);
  const context = saved?.id === jobId ? saved.context : null;
  function remember(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const currentFeatured = readFeaturedDetailReturn(jobId);
    if (currentFeatured) {prepareFeaturedSourceReturn(currentFeatured); return;}
    const current = readNewsDetailReturn(jobId);
    if (current) prepareNewsReturn(current);
  }
  return <Link href={featured?.sourceUrl ?? (context ? "/v2/news" : "/v2/jobs")} scroll={!featured && !context} onClick={remember}
    className="inline-flex min-h-11 items-center text-sm font-bold text-blue-800 underline">
    {featured ? getCatalogTranslation(language, featuredMessages, featured.mode === "all" ? "backFeatured" : "back")
      : context ? getCatalogTranslation(language, newsMessages, "back") : t("viewAll")}
  </Link>;
}
