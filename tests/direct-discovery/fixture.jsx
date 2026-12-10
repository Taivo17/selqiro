// Actual discovery routes, parsers, results/cards and shell; controlled transport,
// anonymous viewer/account, locale and Next navigation boundaries only.
import React, {StrictMode, useMemo, useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import ProductsRoute from '../../app/v2/products/page';
import ServicesRoute from '../../app/v2/services/page';
import JobsRoute from '../../app/v2/jobs/page';
import V2Shell from '../../components/v2/layout/V2Shell';
import {JOB_CATEGORIES} from '../../src/entities/job/model/types';
import {getCatalogTranslation} from '../../lib/i18n/useTranslation';
import {shellUiMessages} from '../../lib/i18n/catalogs/shellUi';

const scenario = JSON.parse(sessionStorage.getItem('direct-discovery-fixture') || '{}');
const listeners = new Set(), languageListeners = new Set();
const publish = () => listeners.forEach(listener => listener());
const subscribe = listener => {listeners.add(listener); return () => listeners.delete(listener);};
const languageSubscribe = listener => {languageListeners.add(listener); return () => languageListeners.delete(listener);};
const urlSnapshot = () => location.pathname + location.search + location.hash;
for (const name of ['pushState', 'replaceState']) {
  const native = history[name].bind(history);
  history[name] = (...args) => {const result = native(...args); publish(); return result;};
}
addEventListener('popstate', publish);
const id = number => '98000000-0000-4000-8000-' + String(number).padStart(12, '0');
const timestamp = '2026-12-10T12:00:00Z';
const centers = [
  {id: id(1), location: {country_code: 'EE', country_name: 'Eesti', place_name: 'Paide', region_name: 'Järva maakond', latitude: 58.885, longitude: 25.557,
    precision: 'locality', source: 'geoapify', source_id: 'synthetic-paide', source_kind: 'city'}},
  {id: id(2), location: {country_code: 'FI', country_name: 'Soome', place_name: 'Helsinki', region_name: 'Uusimaa', latitude: 60.169, longitude: 24.938,
    precision: 'locality', source: 'geoapify', source_id: 'synthetic-helsinki', source_kind: 'city'}},
];
const placeFor = country => country === 'FI' ? {country: 'Soome', city: 'Helsinki'} : {country: 'Eesti', city: 'Paide'};
const listing = (number, country) => ({content_type: 'listing', content_id: String(100 + number), offer_type: null, terms: null,
  title: ['Kontrollkuulutus: jalgratas', 'Kontrollkuulutus: tööriistad', 'Kontrollkuulutus: aiatarbed'][number - 1],
  description_preview: 'Sünteetilised andmed eraldatud brauseritestile.',
  price: {version: 1, kind: 'fixed', amount: String(30 * number), currency: 'EUR', legacy_text: null, legacy_amount: null},
  category: null, subcategory: null, detail_category: null, condition: 'used', ...placeFor(country), image_url: null,
  seller_name: 'Kontrollpakkuja', seller_slug: 'synthetic-seller', seller_avatar_url: null, seller_type: 'private', created_at: timestamp});
const service = (number, country) => ({schema_version: 1, content_type: 'service', content_id: id(100 + number), identity_id: id(90),
  title: 'Kontrollteenus: parandustööd ' + number, description: 'Sünteetilised andmed eraldatud brauseritestile.',
  category: 'vehicle_machinery', subcategory: null, price_type: 'hourly', price_amount: '25.50', currency: 'EUR',
  ...placeFor(country), location_label: null, images: [], seller_name: 'Kontrollpakkuja', seller_slug: 'synthetic-seller', seller_type: 'private',
  published_at: timestamp, updated_at: timestamp});
const job = (number, country, view) => ({schema_version: 1, content_type: 'job', content_id: id(200 + number), identity_id: id(90), status: 'published',
  content: {title: 'Kontrolltöö: insener ' + number, description: 'Sünteetilised andmed eraldatud brauseritestile.', category: 'engineering',
    countryCode: country, city: placeFor(country).city, locationLabel: null, workplaceType: view === 'remote' ? 'remote' : 'on_site',
    employmentType: null, workingTime: null, salaryMin: null, salaryMax: null, salaryCurrency: null, salaryPeriod: null},
  created_at: timestamp, updated_at: timestamp, published_at: timestamp, active_until: '2099-12-16T08:00:00Z',
  employer: {name: 'Kontrollpakkuja', slug: 'synthetic-employer', logo_url: null}});
const rpcScopes = {search_public_marketplace_location_v1: 'marketplace', search_public_services_location_v1: 'services', search_public_jobs_location_v1: 'jobs'};
const gates = [], held = new Set(scenario.hold || []);
export const fixture = {
  language: scenario.language || 'et', requests: [], navigations: [], forbidden: [], failures: {...scenario.failures}, centers,
  hold(kind) {held.add(kind);}, release(kind) {held.delete(kind); gates.filter(gate => gate.kind === kind).forEach(gate => gate.release());},
  navigate(href, replace = false) {
    const url = new URL(href, location.href); if (url.origin !== location.origin) throw Error('Only local fixture routes are allowed.');
    this.navigations.push({href: url.pathname + url.search, replace});
    history[replace ? 'replaceState' : 'pushState'](null, '', url.pathname + url.search + url.hash); window.scrollTo(0, 0);
  },
  setLanguage(language) {this.language = language === 'en' ? 'en' : 'et'; document.documentElement.lang = this.language;
    languageListeners.forEach(listener => listener()); return Promise.resolve(true);},
};
window.__directDiscovery = fixture; document.documentElement.lang = fixture.language;
function forbidden(name) {fixture.forbidden.push(name); throw Error('Unexpected non-public read/write: ' + name);}
async function wait(kind, record, signal) {
  record.aborted = !!signal?.aborted; signal?.addEventListener('abort', () => {record.aborted = true;}, {once: true});
  if (held.has(kind)) await new Promise(release => gates.push({kind, release}));
  record.completed = true;
}
fixture.supabase = {
  rpc(name, args) {
    if (!rpcScopes[name] && name !== 'get_job_categories_v1') return forbidden('rpc:' + name);
    return {abortSignal: async signal => {
      const scope = rpcScopes[name], record = {kind: 'rpc', name, args}; fixture.requests.push(record);
      await wait(scope || 'categories', record, signal);
      if (!scope) return {data: {schema_version: 1, items: JOB_CATEGORIES.map(code => ({code, labels: {en: code, et: code}}))}, error: null, status: 200};
      if (fixture.failures[scope]) return {data: null, error: {message: 'Synthetic read failure'}, status: 503};
      const view = args.p_filters.view || 'local', country = args.p_country_code;
      const cards = Array.from({length: scope === 'marketplace' ? 3 : 2}, (_, index) => scope === 'marketplace'
        ? listing(index + 1, country) : scope === 'services' ? service(index + 1, country) : job(index + 1, country, view));
      return {data: {schema_version: 1, scope, country_code: country, center_id: args.p_center_id,
        sort: args.p_center_id ? 'nearest' : 'newest', view, result_limit: args.p_result_limit,
        items: cards.map((card, index) => ({card, distance_m: args.p_center_id ? index * 1200 : null, location_precision: 'locality'})),
        has_more: false, next_cursor: null, read_at: timestamp}, error: null, status: 200};
    }};
  },
  from(table) {
    if (table !== 'service_categories') return forbidden('from:' + table);
    const chain = {select: () => chain, eq: () => chain, order: () => chain, limit: () => chain,
      then(resolve, reject) {fixture.requests.push({kind: 'categories', table});
        return Promise.resolve({data: [{code: 'vehicle_machinery', parent_code: null, label_et: 'Sõidukid ja masinad', label_en: 'Vehicles and machinery', sort_order: 0}], error: null}).then(resolve, reject);}};
    return new Proxy(chain, {get(target, key) {if (key in target) return target[key]; return () => forbidden('from:' + table + ':' + String(key));}});
  },
  auth: new Proxy({}, {get: (_target, key) => () => forbidden('auth:' + String(key))}),
};
window.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  if (url.origin !== location.origin || url.pathname !== '/api/discovery/locations') return forbidden('fetch:' + url.pathname);
  const body = init.body ? JSON.parse(init.body) : null, action = body?.action || 'resolve';
  if (!['suggest', 'select', 'resolve'].includes(action)) return forbidden('location:' + action);
  const record = {kind: 'location', action, path: url.pathname + url.search, body}; fixture.requests.push(record);
  await wait(action, record, init.signal);
  if (fixture.failures[action]) return Response.json({error: 'synthetic_unavailable'}, {status: 503});
  if (action === 'suggest') return Response.json({suggestions: centers.filter(center => center.location.country_code === body.country_code
    && center.location.place_name.toLowerCase().includes(body.query.toLowerCase())).map(center => ({location: center.location, proof: 'synthetic-' + center.id, expires_at: 4102444800}))});
  const center = centers.find(value => action === 'select' ? 'synthetic-' + value.id === body.proof && value.location.country_code === body.country_code
    : value.id === url.searchParams.get('center') && value.location.country_code === url.searchParams.get('country'));
  return center ? Response.json({center}) : Response.json({error: 'missing'}, {status: 404});
};

class ReadonlySearchParams extends URLSearchParams {
  append() {throw Error('Readonly search parameters');} delete() {throw Error('Readonly search parameters');}
  set() {throw Error('Readonly search parameters');} sort() {throw Error('Readonly search parameters');}
}
export function useFixtureSearchParams() {
  const current = useSyncExternalStore(subscribe, urlSnapshot, urlSnapshot);
  return useMemo(() => new ReadonlySearchParams(new URL(current, location.origin).search), [current]);
}
export function useFixturePathname() {return new URL(useSyncExternalStore(subscribe, urlSnapshot, urlSnapshot), location.origin).pathname;}
const router = {push: href => fixture.navigate(href), replace: href => fixture.navigate(href, true),
  back: () => history.back(), forward: () => history.forward(), refresh: publish, prefetch: () => {}};
export const useFixtureRouter = () => router;
export function useFixtureLanguage() {
  const language = useSyncExternalStore(languageSubscribe, () => fixture.language, () => fixture.language);
  return {language, status: 'ready', error: null, signedIn: false, canChange: true, setLanguage: value => fixture.setLanguage(value), refresh: () => {}};
}
export function useFixtureTranslation(catalog) {const {language} = useFixtureLanguage();
  return {language, t: (key, params) => getCatalogTranslation(language, catalog, key, params)};}
export function FixtureLink({href, children, prefetch: _prefetch, scroll: _scroll, replace, onClick, ...props}) {
  return <a {...props} href={href} onClick={event => {
    onClick?.(event);
    if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && props.target !== '_blank' && !props.download) {
      event.preventDefault(); fixture.navigate(href, replace);
    }
  }}>{children}</a>;
}
export function FixtureAccountActions() {
  const {t} = useFixtureTranslation(shellUiMessages), current = useSyncExternalStore(subscribe, urlSnapshot, urlSnapshot);
  return <div className="flex items-center"><FixtureLink href={'/auth?next=' + encodeURIComponent(current)}
    className="rounded-full bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 sm:px-4 sm:text-sm">
    {t('sign_in')} <span className="hidden sm:inline"> {t('create_account')}</span>
  </FixtureLink></div>;
}
function App() {
  const pathname = useFixturePathname();
  if (pathname === '/v2/products') return <ProductsRoute />;
  if (pathname === '/v2/services') return <ServicesRoute />;
  if (pathname === '/v2/jobs') return <JobsRoute />;
  return <V2Shell><section data-fixture-detail={pathname}><h1>Controlled detail destination</h1><p>{pathname}</p></section></V2Shell>;
}
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
