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

export default function ServiceReturnBackLink({serviceId}: {serviceId: string}) {
  const {language, t} = useV2Translation(serviceEditorMessages);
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
    const currentNews = readNewsDetailReturn(serviceId);
    if (currentNews) {prepareNewsReturn(currentNews); return;}
    const current = readServiceDetailReturn(serviceId);
    if (current) prepareServiceSourceReturn(current);
  }
  return <Link href={newsContext ? "/v2/news" : context?.sourceUrl ?? "/v2/services"} scroll={!context && !newsContext} onClick={remember}
    className="inline-flex min-h-11 items-center font-bold underline">
    {newsContext ? getCatalogTranslation(language, newsMessages, "back") : context?.source === "public-profile" ? getCatalogTranslation(language, listingPresentationMessages, "back_profile") : `← ${t("backServices")}`}
  </Link>;
}
