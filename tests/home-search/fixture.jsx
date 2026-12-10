// Real homepage, shell, search hooks and picker. Only router/account/locale and
// same-origin location HTTP responses are controlled by this browser fixture.
import React, {StrictMode, useMemo, useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import V2Page from '../../app/v2/page';
import V2Shell from '../../components/v2/layout/V2Shell';
import {getCatalogTranslation} from '../../lib/i18n/useTranslation';
import {shellUiMessages} from '../../lib/i18n/catalogs/shellUi';

const scenario = JSON.parse(sessionStorage.getItem('home-search-fixture') || '{}');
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

const centerId = number => '99000000-0000-4000-8000-' + String(number).padStart(12, '0');
const locationRow = (country, name, region, latitude, longitude) => ({
  country_code: country, country_name: country === 'EE' ? 'Eesti' : 'Soome',
  place_name: name, region_name: region, latitude, longitude,
  precision: 'locality', source: 'geoapify', source_id: 'synthetic-' + name.toLowerCase(), source_kind: 'city',
});
const centers = [
  {id: centerId(1), location: locationRow('EE', 'Paide', 'Järva maakond', 58.885, 25.557)},
  {id: centerId(2), location: locationRow('EE', 'Tallinn', 'Harju maakond', 59.437, 24.753)},
  {id: centerId(3), location: locationRow('FI', 'Helsinki', 'Uusimaa', 60.169, 24.938)},
];
const suggestion = center => ({location: center.location, proof: 'synthetic-' + center.id, expires_at: 4102444800});
const gates = [], held = new Set(scenario.hold || []);
export const fixture = {
  language: scenario.language || 'et', requests: [], navigations: [], forbiddenRequests: [],
  failures: {...scenario.failures}, centers,
  hold(action) {held.add(action);},
  release(action) {held.delete(action); gates.filter(gate => gate.action === action).forEach(gate => gate.release());},
  navigate(href, replace = false) {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) throw Error('Fixture router only supports local routes.');
    this.navigations.push({href: url.pathname + url.search, replace});
    history[replace ? 'replaceState' : 'pushState'](null, '', url.pathname + url.search + url.hash);
  },
  setLanguage(language) {
    this.language = language === 'en' ? 'en' : 'et'; document.documentElement.lang = this.language;
    languageListeners.forEach(listener => listener()); return Promise.resolve(true);
  },
};
window.__homeSearch = fixture;
document.documentElement.lang = fixture.language;

window.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  const body = init.body ? JSON.parse(init.body) : null;
  const action = init.method === 'POST' ? body?.action : 'resolve';
  const record = {path: url.pathname + url.search, action, method: init.method || 'GET', body,
    credentials: init.credentials, aborted: !!init.signal?.aborted, completed: false};
  fixture.requests.push(record);
  if (url.origin !== location.origin || url.pathname !== '/api/discovery/locations'
    || !['suggest', 'select', 'resolve'].includes(action)) {
    fixture.forbiddenRequests.push(record); throw Error('Unexpected non-discovery request.');
  }
  init.signal?.addEventListener('abort', () => {record.aborted = true;}, {once: true});
  if (held.has(action)) await new Promise(release => gates.push({action, release}));
  record.completed = true;
  const status = fixture.failures[action];
  if (status) return Response.json({error: 'synthetic_unavailable'}, {status});
  if (action === 'suggest') {
    const query = body.query.normalize('NFKC').toLowerCase();
    return Response.json({suggestions: centers.filter(center => center.location.country_code === body.country_code
      && center.location.place_name.toLowerCase().includes(query)).map(suggestion)});
  }
  const center = centers.find(value => action === 'select'
    ? 'synthetic-' + value.id === body.proof && value.location.country_code === body.country_code
    : value.id === url.searchParams.get('center') && value.location.country_code === url.searchParams.get('country'));
  return center ? Response.json({center}) : Response.json({error: 'missing'}, {status: 404});
};

// Match the documented Next native-history integration, including Back/Forward.
class ReadonlySearchParams extends URLSearchParams {
  append() {throw Error('Readonly search parameters');}
  delete() {throw Error('Readonly search parameters');}
  set() {throw Error('Readonly search parameters');}
  sort() {throw Error('Readonly search parameters');}
}
export function useFixtureSearchParams() {
  const current = useSyncExternalStore(subscribe, urlSnapshot, urlSnapshot);
  return useMemo(() => new ReadonlySearchParams(new URL(current, location.origin).search), [current]);
}
export function useFixturePathname() {
  return new URL(useSyncExternalStore(subscribe, urlSnapshot, urlSnapshot), location.origin).pathname;
}
const router = {push: href => fixture.navigate(href), replace: href => fixture.navigate(href, true),
  back: () => history.back(), forward: () => history.forward(), refresh: publish, prefetch: () => {}};
export const useFixtureRouter = () => router;
export function useFixtureLanguage() {
  const language = useSyncExternalStore(languageSubscribe, () => fixture.language, () => fixture.language);
  return {language, status: 'ready', error: null, signedIn: false, canChange: true,
    setLanguage: value => fixture.setLanguage(value), refresh: () => {}};
}
export function useFixtureTranslation(catalog) {
  const {language} = useFixtureLanguage();
  return {language, t: (key, params) => getCatalogTranslation(language, catalog, key, params)};
}
export function FixtureLink({href, children, prefetch: _prefetch, scroll: _scroll, replace, onClick, ...props}) {
  return <a {...props} href={href} onClick={event => {
    onClick?.(event);
    if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey
      && !event.altKey && props.target !== '_blank' && !props.download) {
      event.preventDefault(); fixture.navigate(href, replace);
    }
  }}>{children}</a>;
}
// Preserve the production signed-out account control's size and translations.
export function FixtureAccountActions() {
  const {t} = useFixtureTranslation(shellUiMessages);
  const href = '/auth?next=' + encodeURIComponent(useSyncExternalStore(subscribe, urlSnapshot, urlSnapshot));
  return <div className="flex items-center"><FixtureLink href={href}
    className="rounded-full bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 sm:px-4 sm:text-sm">
    {t('sign_in')} <span className="hidden sm:inline"> {t('create_account')}</span>
  </FixtureLink></div>;
}
function App() {
  const pathname = useFixturePathname();
  return pathname === '/v2' ? <V2Page /> : <V2Shell>
    <section data-fixture-result-route={pathname}><h1>Discovery destination</h1><p>{pathname}</p></section>
  </V2Shell>;
}
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
