'use strict';
const assert = require('node:assert/strict');
const {clientHookHarness} = require('./horse-publication-timing-hook-harness.cjs');
const {fixture, draft, policies, actor} = require('./horse-publication-timing-fixture.cjs');
const {HorsePublicationSession} = require('../../src/entities/horse-offer/model/horsePublicationSession.ts');
const {PublicationPhotoPreparationLane} = require('../../src/entities/listing/model/publicationPhotoPreparationLane.ts');
const {selectOfferLocation} = require('../../src/entities/location/model/offerLocation.ts');
const nodes = tree => Array.isArray(tree) ? tree.flatMap(nodes) : tree && typeof tree === 'object' ? [tree, ...nodes(tree.props?.children)] : [];

/** Real hook and create onSubmit; child fields are inert JSX tokens so the test
 * exercises orchestration without claiming a browser render or user gesture. */
async function createFixture(work, {count = 1, capture, beforeMount} = {}) {
  const f = fixture(count), form = draft(), saved = new Map(), controllers = [];
  // The create route now captures its checked location selection. Keep the
  // synthetic form valid without calling a real location/auth provider.
  form.horseLocations.specific = selectOfferLocation(form.horseLocations.specific, {
    location: {country_code: 'EE', country_name: 'Eesti', place_name: 'Paide', region_name: '', latitude: 58.886, longitude: 25.557,
      precision: 'locality', source: 'geoapify', source_id: 'synthetic-paide', source_kind: 'city'},
    proof: 'synthetic.horse.location', expires_at: 4102444800,
  });
  form.files = f.originals; const previous = Object.fromEntries(['localStorage', 'navigator'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL; let allowed = true, captures = 0, hashes = 0, ids = 0;
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => {saved.set(key, value); f.deps.writeJournal(JSON.parse(value));},
    removeItem: key => {saved.delete(key); f.deps.clearJournal();},
  }});
  Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {locks: {request: async (_key, _options, callback) => callback({})}}});
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  const overrides = {
    'src/entities/horse-offer/model/horsePublicationSession.ts': {HorsePublicationSession: class extends HorsePublicationSession {
      constructor(deps) {super({...deps, timingClock: f.deps.timingClock,
        digest: bytes => {hashes++; return deps.digest(bytes);}, uuid: () => {ids++; return deps.uuid();}}); controllers.push(this);}
    }},
    'src/entities/horse-offer/api/horsePublicationClient.ts': f.clients.horse,
    'src/entities/listing/api/publicationJourneyClient.ts': f.clients.parts,
    'src/entities/listing/model/listingPhotoPreparation.ts': {prepareListingPhoto: f.deps.preparePhoto},
    'src/shared/config/v2Integration.ts': {publicationUploadOrigin: () => undefined},
    'src/shared/i18n/V2LanguageProvider.tsx': {useV2Translation: catalog => ({language: 'et', t: key => catalog.et[key] ?? catalog.en[key]})},
    'src/features/listing-create/model/useListingCreateDraft.ts': {useListingCreateDraft: () => ({...form,
      ...Object.fromEntries(Object.keys(form).map(key => ['set' + key[0].toUpperCase() + key.slice(1), () => {}]))})},
    'src/features/listing-create/model/useOrdinaryListingLocation.ts': {useOrdinaryListingLocation() {}},
    'src/features/listing-create/model/useHorseOfferLocationDefault.ts': {useHorseOfferLocationDefault() {}},
    'src/features/listing-create/model/useOrdinaryListingCurrency.ts': {useOrdinaryListingCurrency: () => () => {}},
  };
  for (const component of ['OrdinaryPublicationAction', 'OrdinaryListingFields', 'ListingCreateContentTypeSelector', 'HorseOfferTypeSelector',
    'HorseOfferBasicFields', 'HorseOfferUseFields', 'HorseOfferDisclosureFields', 'HorseOfferPriceFields', 'HorseOfferLocationFields', 'HorseVerifiedLocationFields',
    'HorseOfferPublicationGate', 'ListingCreateTextFields', 'ListingCreateImageFields', 'LocalListingDraftStatus'])
    overrides[`src/features/listing-create/components/${component}.tsx`] = {__esModule: true, default: component};
  overrides['src/features/horse-publication/components/HorsePublicationAction.tsx'] = {__esModule: true, default: 'HorsePublicationAction'};
  const h = clientHookHarness(overrides);
  const lane = new PublicationPhotoPreparationLane(f.deps.preparePhoto);
  const props = {userId: actor.userId, entry: {actor, captureSubmission() {captures++; capture?.(f); return () => {};}, finishHorse() {}},
    publication: {ownsForm: () => allowed, canAct: () => allowed, contextReady: true, contextError: null, enabled: true,
      view: {phase: 'editing'}, retryContext() {}, prepareLocalPhoto: lane.preparePhoto}};
  try {
    beforeMount?.({f, form, props, lane});
    const Form = h.load('src/features/listing-create/components/ListingCreateIdentityForm.tsx').default;
    h.mount(() => Form(props)); await h.flush();
    const action = () => nodes(h.current).find(node => node.type === 'HorsePublicationAction').props;
    const accept = async () => {nodes(h.current).find(node => node.type === 'HorseOfferPublicationGate').props.onPoliciesChange(policies()); await h.flush();};
    await work({f, form, props, h, action, accept, controllers, saved, lane,
      get captures() {return captures;}, get hashes() {return hashes;}, get ids() {return ids;}, set allowed(value) {allowed = value;},
      rerender: changes => {if (changes) Object.assign(props, changes); return h.rerender(() => Form(props));},
      renderBeforeEffects: changes => h.renderWithoutEffects(() => Form({...props, ...changes}))});
  } finally {
    h.close(); f.session.invalidate(); assert.equal(h.listenerCount('storage'), 0); assert.equal(h.listenerCount('beforeunload'), 0);
    for (const [key, descriptor] of Object.entries(previous)) {if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];}
    if (origin === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = origin;
  }
}
module.exports = {createFixture, nodes};
