import React, {StrictMode, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PUBLIC_SEARCH_PAGE_SIZE} from '../../src/entities/listing/model/publicSearch';
import {EMPTY_JOB_SEARCH} from '../../src/entities/job/model/types';
import {usePublicListingSearch} from '../../src/features/public-listing-search/model/usePublicListingSearch';
import {usePublicSearchUrl} from '../../src/features/public-listing-search/model/usePublicSearchUrl';
import {usePublicSearchReturn} from '../../src/features/public-listing-search/model/usePublicSearchReturn';
import SearchResults from '../../src/features/public-listing-search/components/SearchResults';
import {usePublicServiceSearch} from '../../src/features/service-detail/model/usePublicServiceSearch';
import {useJobDiscovery} from '../../src/features/jobs/model/useJobDiscovery';
import {useScrollBatchTrigger} from '../../src/shared/discovery/useScrollBatchTrigger';

const listing = (number, query) => ({id: String(number), title: `${query || 'Pakkumine'} ${number}`, description: 'Avaliku otsingu näidisandmed',
  price: '120 EUR', priceAmount: '120', imageUrl: null, category: null, subcategory: null, detailCategory: null,
  condition: 'used', country: 'Eesti', city: 'Paide', sellerName: 'Testprofiil', createdAt: '2026-11-30T12:00:00Z'});
export const fixture = {
  current: null, requests: [], audience: 'public', overlap: false, failNext: false, deferNext: false, releases: [],
  navigate(href) {history.pushState(null, '', href); window.dispatchEvent(new Event('fixture-navigation')); window.scrollTo(0, 0);},
  async read(kind, query, offset, signal, limit = PUBLIC_SEARCH_PAGE_SIZE) {
    const request = {kind, query, offset, limit, aborted: signal.aborted}; this.requests.push(request);
    signal.addEventListener('abort', () => {request.aborted = true;}, {once: true});
    const failure = offset > 0 && this.failNext; if (failure) this.failNext = false;
    if (offset > 0 && this.deferNext) {this.deferNext = false; await new Promise(resolve => this.releases.push(resolve));}
    else await new Promise(resolve => setTimeout(resolve, 45));
    if (failure) {request.failed = true; throw Error('Synthetic next-page failure');}
    const numbers = Array.from({length: Math.max(0, Math.min(limit, 90 - offset))}, (_, index) => offset + index + 1);
    if (this.overlap && offset === 30) numbers[0] = 30;
    const items = numbers.map(number => listing(number, query)), hasMore = offset + limit < 90;
    request.completed = true;
    if (kind === 'jobs') return {schema_version: 1, items: items.map(item => ({content_id: item.id, content: {title: item.title}})),
      result_limit: limit, has_more: hasMore, next_cursor: hasMore ? {id: String(offset + limit), published_at: '2026-11-30T12:00:00Z'} : null,
      read_at: '2026-12-01T10:00:00Z'};
    return {items, totalCount: kind === 'services' ? 90 : '90', offset, hasMore, nextOffset: hasMore ? offset + limit : null, windowLimitReached: false};
  },
  snapshot() {return {count: this.current?.page?.items.length ?? 0, ids: this.current?.page?.items.map(item => item.id ?? item.content_id) ?? [],
    loading: this.current?.loading, loadingMore: this.current?.loadingMore, error: !!this.current?.error, requests: this.requests};},
};
window.__scrollDiscovery = fixture;
function ListingSearch() {
  const url = usePublicSearchUrl(), result = usePublicListingSearch(url.input, fixture.audience, !url.error);
  fixture.current = result;
  usePublicSearchReturn(!result.loading && !result.error && !!result.page, result.page?.items.map(item => item.id) ?? [], 'browser-listings');
  return <><label>Otsi <input id="query" value={url.input.query} onChange={event => {window.scrollTo(0, 0); url.change({query: event.target.value});}} /></label>
    <SearchResults page={result.page} loading={result.loading} loadingMore={result.loadingMore} error={result.error} offset={url.input.offset}
      onPage={offset => {url.goToOffset(offset); void result.reload();}} onLoadMore={result.loadMore} onRetry={result.retry}
      onReset={() => url.change({query: ''})}/></>;
}
function AppendView({result, query, setQuery, kind}) {
  const busy = result.loading || result.loadingMore, items = result.page?.items ?? [];
  const more = result.page?.hasMore ?? result.page?.has_more;
  const grid = useScrollBatchTrigger(items.length, !!more && !busy && !result.error, () => {void result.loadMore();});
  fixture.current = result;
  return <><label>Otsi <input id="query" value={query} onChange={event => {window.scrollTo(0, 0); setQuery(event.target.value);}} /></label>
    {busy && !items.length ? <p role="status">Laen…</p> : null}
    {result.error ? <div role="alert">Laadimine ei õnnestunud. <button onClick={result.retry}>Proovi uuesti</button></div> : null}
    <div ref={grid} className="grid">{items.map(item => <article data-scroll-card={item.id ?? item.content_id} key={item.id ?? item.content_id}><h2>{item.title ?? item.content.title}</h2><p>{kind}</p></article>)}</div>
    {more ? <button disabled={busy} onClick={() => {void result.loadMore();}}>{busy ? 'Laen juurde…' : 'Laadi rohkem'}</button> : null}</>;
}
function ServiceSearch() {
  const [query, setQuery] = useState('');
  const result = usePublicServiceSearch({query, category: null, subcategory: null, country: null, city: null}, {audience: fixture.audience});
  return <AppendView result={result} query={query} setQuery={setQuery} kind="Teenus"/>;
}
function JobSearch() {
  const [query, setQuery] = useState(''), result = useJobDiscovery({...EMPTY_JOB_SEARCH, query});
  return <AppendView result={result} query={query} setQuery={setQuery} kind="Tööpakkumine"/>;
}
function App() {
  const [route, setRoute] = useState(location.pathname), [, refresh] = useState(0);
  useEffect(() => {
    const update = () => {setRoute(location.pathname); refresh(value => value + 1);};
    window.addEventListener('popstate', update); window.addEventListener('fixture-navigation', update);
    fixture.switchAudience = value => {fixture.audience = value; refresh(value => value + 1);};
    return () => {window.removeEventListener('popstate', update); window.removeEventListener('fixture-navigation', update);};
  }, []);
  return <main><h1>{route.startsWith('/v2/listing/') ? 'Kuulutuse vaade' : 'Kerimisega otsing'}</h1>
    {route.startsWith('/v2/listing/') ? <button onClick={() => history.back()}>Tagasi</button>
      : route === '/v2/jobs' ? <JobSearch/> : route === '/v2/services' ? <ServiceSearch/> : <ListingSearch/>}</main>;
}
createRoot(document.getElementById('root')).render(<StrictMode><App/></StrictMode>);
