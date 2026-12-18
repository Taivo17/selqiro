"use client";
import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { getCatalogTranslation } from "../../../../lib/i18n/useTranslation";
import { listingPresentationMessages } from "../../../../lib/i18n/catalogs/listingPresentation";
import { serviceEditorMessages } from "../../service-editor/model/serviceEditorMessages";
import { isPlainServiceClick, prepareServiceSourceReturn, readServiceDetailReturn, type ServiceReturnContext } from "../model/serviceReturnContext";
import { prepareNewsReturn, readNewsDetailReturn, type NewsReturnContext } from "../../news/model/newsReturnContext";
import { newsMessages } from "../../news/model/newsMessages";
import { featuredMessages } from "../../../shared/discovery/featuredMessages";
import { readFeaturedDetailReturn, prepareFeaturedSourceReturn } from "../../../shared/discovery/featuredDiscoveryReturn";
import { useFeaturedDetailReturn } from "../../../shared/discovery/useFeaturedDetailReturn";

export default function ServiceReturnBackLink({serviceId}: {serviceId: string}) {
  const {language, t} = useV2Translation(serviceEditorMessages);
  const featured = useFeaturedDetailReturn(serviceId);
  const [saved, setSaved] = useState<{id: string; context: ServiceReturnContext | null} | null>(null);
  const [news, setNews] = useState<{id: string; context: NewsReturnContext | null} | null>(null);
  useEffect(() => {
    const read = () => {
      setSaved({id: serviceId, context: readServiceDetailReturn(serviceId)});
      setNews({id: serviceId, context: readNewsDetailReturn(serviceId)});
    };
    read(); window.addEventListener?.("popstate", read);
    return () => window.removeEventListener?.("popstate", read);
  }, [serviceId]);
  const context = saved?.id === serviceId ? saved.context : null;
  const newsContext = news?.id === serviceId ? news.context : null;
  function remember(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainServiceClick(event)) return;
    const currentFeatured = readFeaturedDetailReturn(serviceId);
    if (currentFeatured) {prepareFeaturedSourceReturn(currentFeatured); return;}
    const currentNews = readNewsDetailReturn(serviceId);
    if (currentNews) {prepareNewsReturn(currentNews); return;}
    const current = readServiceDetailReturn(serviceId);
    if (current) prepareServiceSourceReturn(current);
  }
  return <Link href={featured?.sourceUrl ?? (newsContext ? "/v2/news" : context?.sourceUrl ?? "/v2/services")} scroll={!featured && !context && !newsContext} onClick={remember}
    className="inline-flex min-h-11 items-center font-bold underline">
    {featured ? getCatalogTranslation(language, featuredMessages, featured.mode === "all" ? "backFeatured" : "back")
      : newsContext ? getCatalogTranslation(language, newsMessages, "back") : context?.source === "public-profile" ? getCatalogTranslation(language, listingPresentationMessages, "back_profile") : `← ${t("backServices")}`}
  </Link>;
}
