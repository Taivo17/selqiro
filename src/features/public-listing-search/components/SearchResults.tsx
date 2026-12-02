"use client";
import { renderUiMessage } from "@/lib/i18n/interfaceMessage";
import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";
import { publicUiMessages } from "@/lib/i18n/catalogs/publicUi";
import type { PublicSearchPage } from "../../../entities/listing/model/publicSearchResponse";
import { formatSearchCount } from "../../../entities/listing/model/publicSearch";
import { useScrollBatchTrigger } from "../../../shared/discovery/useScrollBatchTrigger";
import { listingSearchId, type ListingSearchWindow } from "../model/listingSearchWindow";
import SearchResultCard from "./SearchResultCard";

export default function SearchResults({page, loading, loadingMore = false, error, offset, onPage, onLoadMore, onRetry, onReset}: {
  page: PublicSearchPage | ListingSearchWindow | null; loading: boolean; loadingMore?: boolean; error: string | null; offset: number;
  onPage: (offset: number) => void; onLoadMore?: () => void; onRetry: () => void; onReset: () => void;
}) {
  const {language: uiLanguage, t} = useV2Translation(publicUiMessages);
  const firstOffset = page && "firstOffset" in page ? page.firstOffset : offset;
  const more = () => {if (onLoadMore) onLoadMore(); else if (page?.nextOffset != null) onPage(page.nextOffset);};
  const grid = useScrollBatchTrigger(page?.items.length ?? 0, !!page?.hasMore && page.nextOffset !== null && !loading && !loadingMore && !error, more);
  const button = "min-h-11 rounded-full border border-neutral-300 bg-white px-5 py-2 text-sm font-bold disabled:opacity-40";
  return <div aria-busy={loading || loadingMore}>
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <h2 className="text-xl font-black">{t("search_results")}</h2>
      <p role="status" className="text-sm text-neutral-600">{loading ? t("searching") : page
        ? t(page.totalCount === "1" ? "listing_count_one" : "listing_count_other", {count: formatSearchCount(page.totalCount, uiLanguage)}) : ""}</p>
    </div>
    {loading && !page ? <div aria-hidden="true" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({length: 6}, (_, i) => <div key={i} className="rounded-[26px] border border-neutral-200 bg-white p-3">
        <div className="aspect-[4/3] rounded-[20px] bg-neutral-100 md:aspect-[16/10]" />
        <div className="my-4 h-6 w-3/4 rounded bg-neutral-100" /><div className="my-4 h-5 w-1/2 rounded bg-neutral-100" />
      </div>)}
    </div> : null}
    {!loading && error ? <div role="alert" className="mb-5 space-y-4 rounded-2xl border border-red-200 bg-white p-5">
      <h3 className="font-bold">{t("could_not_load_listings")}</h3><p>{renderUiMessage(uiLanguage, error)}</p>
      <button type="button" className={button} onClick={onRetry}>{t("try_again")}</button>
      <button type="button" className={button + " ml-2"} onClick={onReset}>{t("start_again")}</button>
    </div> : null}
    {!loading && page && !page.items.length ? <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6">
      <h3 className="text-lg font-bold">{t("no_listings_found")}</h3>
      <p className="text-sm text-neutral-600">{t("try_fewer_keywords_or_a_broader_category_and_location")}</p>
      {offset > 0 ? <button type="button" className={button} onClick={() => onPage(0)}>{t("first_page")}</button> : null}
      <button type="button" className={button} onClick={onReset}>{t("clear_search")}</button>
    </div> : null}
    {page && page.items.length > 0 ? <>
      {firstOffset > 0 ? <button type="button" className={button + " mb-5"} onClick={() => onPage(0)}>{t("first_page")}</button> : null}
      <div ref={grid} className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
        {page.items.map(item => <SearchResultCard key={listingSearchId(item)} item={item}
          returnWindow={{firstOffset: offset, loadedOffset: page.offset, targetOffset: "origins" in page ? page.origins[listingSearchId(item)] ?? firstOffset : offset}} />)}
      </div>
      <div className="mt-6 flex flex-col items-center gap-3">
        <span className="text-sm text-neutral-600">{formatSearchCount(String(firstOffset + 1), uiLanguage)}–{formatSearchCount(String(firstOffset + page.items.length), uiLanguage)}</span>
        {page.nextOffset !== null ? <button type="button" className={button} disabled={loading || loadingMore}
          onClick={more}>{t(loadingMore ? "loading_more" : "load_more")}</button> : null}
      </div>
      {page.windowLimitReached ? <p role="status" className="mt-4 text-sm">{t("there_are_many_results_refine_your_search_to_see_more")}</p> : null}
    </> : null}
  </div>;
}
