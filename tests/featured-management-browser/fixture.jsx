// Actual management view, dialog, session, client parsers and pending journal.
// Account/profile and HTTP responses are synthetic; no hosted service is used.
import React, {StrictMode, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {getCatalogTranslation} from '../../lib/i18n/useTranslation';
import {FeaturedManagementView, FeaturedOfferAction, FeaturedManagementNotice} from '../../src/features/featured-management/components/FeaturedManagementProvider';
import {FeaturedManagementSession} from '../../src/features/featured-management/model/featuredManagementSession';
import {browserFeaturedPendingJournal} from '../../src/features/featured-management/model/featuredPendingJournal';
import {readFeaturedManagementStatus, mutateFeaturedManagement, readFeaturedManagementOperation} from '../../src/features/featured-management/model/featuredManagementClient';
import {featuredOfferKey} from '../../src/entities/featured-management/model/protocol';

const scenario = JSON.parse(sessionStorage.getItem('featured-management-fixture') || '{}');
const id = value => '97000000-0000-4000-8000-' + String(value).padStart(12, '0');
const userId = id(1), identityA = id(2), identityB = id(3);
const now = () => new Date().toISOString();
const kinds = ['listing', 'horse_offer', 'service', 'job'];
const titles = ['Tööriistakomplekt', 'Hobuse kuulutus', 'Remonditeenus', 'Ehitaja'];
const offers = kinds.map((kind, index) => ({kind, offerId: kind === 'listing' ? '901' : id(100 + index), title: titles[index]}));
const database = JSON.parse(sessionStorage.getItem('featured-management-database') || '{"entitlements":{},"operations":{}}');
const requests = JSON.parse(sessionStorage.getItem('featured-management-requests') || '[]');
const gates = [];
let actor, controller, renderIdentity;
const key = (identity, offer) => identity + ':' + featuredOfferKey(offer);
function save() {sessionStorage.setItem('featured-management-database', JSON.stringify(database));}
function log(request) {requests.push(request); sessionStorage.setItem('featured-management-requests', JSON.stringify(requests));}
function currentState(receipt) {
  return receipt.state === 'revoked' ? 'revoked' : Date.parse(receipt.endsAt) <= Date.now() ? 'expired'
    : Date.parse(receipt.startsAt) > Date.now() ? 'scheduled' : 'active';
}
if (scenario.existing && !Object.keys(database.entitlements).length) {
  database.entitlements[key(identityA, offers[0])] = {entitlementId: id(500),
    startsAt: new Date(Date.now() - 60000).toISOString(), endsAt: new Date(Date.now() + 86400000).toISOString(), state: 'active'};
  save();
}
export const fixture = {
  requests, forbidden: [], mode: scenario.mode || 'normal', failOperation: !!scenario.failOperation,
  holdOperation: false,
  release() {gates.splice(0).forEach(resolve => resolve());},
  setMode(mode) {this.mode = mode;},
  switchIdentity() {
    controller.abort(); bind(identityB); renderIdentity?.(identityB);
  },
  snapshot() {return {requests, forbidden: this.forbidden, database,
    pending: Object.keys(sessionStorage).filter(name => name.startsWith('selqiro.featured.pending.v1:')),
    state: session.getSnapshot()};},
};
function denied(name) {fixture.forbidden.push(name); throw new Error('Unexpected fixture boundary: ' + name);}
window.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/v2/featured-management/')) return denied(url.pathname);
  const action = url.pathname.split('/').at(-1), body = JSON.parse(init.body);
  if (init.method !== 'POST' || !['status', 'grant', 'revoke', 'operation'].includes(action)) return denied(action);
  log({action, body});
  const common = {schemaVersion: 1, actorUserId: body.expectedUserId, identityId: body.expectedIdentityId, readAt: now()};
  let result;
  if (action === 'status') {
    result = {...common, canManage: scenario.admin !== false, mode: 'test', items: scenario.admin === false ? [] : body.offers.map(offer => {
      const saved = database.entitlements[key(body.expectedIdentityId, offer)];
      const receipt = saved && ['active', 'scheduled'].includes(currentState(saved)) ? saved : null;
      const eligible = !(scenario.ineligible && offer.kind === 'listing');
      return {...offer, eligible, canActivate: eligible && !receipt, canRevoke: !!receipt,
        status: receipt ? currentState(receipt) : eligible ? 'none' : 'unavailable',
        entitlementId: receipt?.entitlementId ?? null, startsAt: receipt?.startsAt ?? null,
        endsAt: receipt?.endsAt ?? null, otherEntitlementCount: 0};
    })};
  } else {
    const operation = {action: body.action, operationId: body.operationId, kind: body.kind, offerId: body.offerId};
    if (action === 'operation') {
      if (fixture.holdOperation) await new Promise(resolve => gates.push(resolve));
      if (fixture.failOperation) throw new TypeError('Synthetic lost read response');
      const saved = database.operations[body.operationId];
      result = {...common, ...operation, readAt: now(), outcome: saved ? 'observed' : 'not_found',
        receipt: saved ? {...saved, state: currentState(saved)} : null};
    } else {
      let receipt = database.operations[body.operationId];
      if (!receipt) {
        receipt = action === 'grant' ? {entitlementId: id(500 + Object.keys(database.operations).length),
          startsAt: body.startsAt, endsAt: body.endsAt, state: 'active'}
          : {...database.entitlements[key(body.expectedIdentityId, body)], state: 'revoked'};
        database.entitlements[key(body.expectedIdentityId, body)] = receipt;
        database.operations[body.operationId] = receipt; save();
      }
      if (fixture.mode === 'hold') await new Promise(resolve => gates.push(resolve));
      if (fixture.mode === 'lost') throw new TypeError('Synthetic lost write response');
      result = {...common, ...operation, readAt: now(), outcome: 'applied', receipt: {...receipt, state: currentState(receipt)}};
    }
  }
  return new Response(JSON.stringify(result), {status: 200, headers: {'content-type': 'application/json'}});
};
const session = new FeaturedManagementSession({status: readFeaturedManagementStatus, mutate: mutateFeaturedManagement,
  operation: readFeaturedManagementOperation, journal: browserFeaturedPendingJournal()});
function bind(identity) {
  controller = new AbortController();
  actor = Object.freeze({expectedUserId: userId, expectedIdentityId: identity, accessToken: 'synthetic-browser-only',
    signal: controller.signal, generation: identity === identityA ? 1 : 2});
  session.bind(actor, value => value === actor && !value.signal.aborted);
}
bind(identityA);
window.__featuredManagement = fixture;
export function useFixtureTranslation(catalog) {
  return {language: 'et', t: (name, values) => getCatalogTranslation('et', catalog, name, values)};
}
function App() {
  const [identity, setIdentity] = useState(identityA); renderIdentity = setIdentity;
  return <main className="mx-auto min-h-screen max-w-4xl space-y-5 bg-neutral-50 p-4 sm:p-8">
    <h1 className="text-3xl font-black">Minu ala</h1>
    <FeaturedManagementView session={session} publisherName={identity === identityA ? 'Kontrollprofiil' : 'Teine kontrollprofiil'}>
      <FeaturedManagementNotice />
      <div className="space-y-4">{offers.map(offer => <article key={offer.kind} data-management-offer={offer.kind}
        className="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="min-w-0 flex-1"><h2 className="break-words text-lg font-bold">{offer.title}</h2><p className="mt-1 text-sm text-neutral-500">Avaldatud pakkumine</p></div>
        <div className="min-w-0 sm:w-56"><FeaturedOfferAction {...offer} identityId={identity} /></div>
      </article>)}
      <article data-management-offer="draft" className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-bold">Mustand</h2><FeaturedOfferAction kind="listing" offerId="902" title="Mustand" identityId={identity} eligible={false} />
      </article></div>
    </FeaturedManagementView>
  </main>;
}
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
