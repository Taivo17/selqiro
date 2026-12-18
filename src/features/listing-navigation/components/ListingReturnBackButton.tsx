"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useV2Language } from "../../../shared/i18n/V2LanguageProvider";
import { getListingReturnBackLabel, markListingReturnFallbackNavigation,
  readListingReturnContext, type ListingReturnContext } from "../model/listingReturnContext";
import { readNewsDetailReturn, prepareNewsReturn, type NewsReturnContext } from "../../news/model/newsReturnContext";
import { getCatalogTranslation } from "../../../../lib/i18n/useTranslation";
import { featuredMessages } from "../../../shared/discovery/featuredMessages";
import { readFeaturedDetailReturn, prepareFeaturedSourceReturn } from "../../../shared/discovery/featuredDiscoveryReturn";
import { useFeaturedDetailReturn } from "../../../shared/discovery/useFeaturedDetailReturn";

/** Shared by numeric listings and canonical horse UUIDs; the saved ID must match the viewed detail. */
export default function ListingReturnBackButton({listingId, className, fallbackHref = "/v2/products"}: {
  listingId: string; className: string; fallbackHref?: string;
}) {
  const {language} = useV2Language(), router = useRouter();
  const featured = useFeaturedDetailReturn(listingId);
  const [saved, setSaved] = useState<{id: string; context: ListingReturnContext | null} | null>(null);
  const [news, setNews] = useState<{id: string; context: NewsReturnContext | null} | null>(null);
  useEffect(() => {
    // Browser session history is unavailable during server rendering; adopt it after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved({id: listingId, context: readListingReturnContext(listingId)});
    setNews({id: listingId, context: readNewsDetailReturn(listingId)});
  }, [listingId]);
  const context = saved?.id === listingId ? saved.context : null;
  function back() {
    const featuredContext = readFeaturedDetailReturn(listingId);
    if (featuredContext) {prepareFeaturedSourceReturn(featuredContext); router.push(featuredContext.sourceUrl, {scroll: false}); return;}
    const newsContext = readNewsDetailReturn(listingId);
    if (newsContext) {prepareNewsReturn(newsContext); router.push("/v2/news", {scroll: false}); return;}
    const current = readListingReturnContext(listingId);
    if (!current) {router.push(fallbackHref); return;}
    if (window.history.length > 1) {router.back(); return;}
    markListingReturnFallbackNavigation(current);
    router.push(current.sourceUrl);
  }
  return <button type="button" onClick={back} className={className}>
    {featured ? getCatalogTranslation(language, featuredMessages, featured.mode === "all" ? "backFeatured" : "back")
      : news?.id === listingId && news.context ? language === "et" ? "Tagasi uudistesse" : "Back to news" : getListingReturnBackLabel(context, language)}
  </button>;
}
