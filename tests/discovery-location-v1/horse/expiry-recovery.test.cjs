'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, U, I, J, P} = require('../../helpers/jobs-public-loader.cjs');
const load = loader();
const {HorsePublicationSession} = load('src/entities/horse-offer/model/horsePublicationSession.ts');
const {createListingCreateDraft} = load('src/features/listing-create/model/listingCreateDraft.ts');
const {buildHorseOfferDraftSaveInput} = load('src/features/listing-create/model/horseOfferDraftSave.ts');
const {applyHorseOfferPublicationConfirmationGroupChange} = load('src/features/listing-create/model/horseOfferPublicationGate.ts');
const catalog = load('src/features/horse-publication/model/horsePublicationMessages.ts').horsePublicationMessages;

test('only the explicit horse-location refusal gets the reselect message; unrelated rejection stays generic', async () => {
  let response = {status: 409, json: {error: 'refused', code: '22023', message: 'horse_location_reselect'}};
  const boundary = loader({
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {auth: {getSession: async () => ({data: {session: {user: {id: U}, access_token: 'synthetic'}}, error: null})}}},
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => true},
    'src/entities/listing/api/privateUploadHttp.ts': {privateUploadHttp: async () => response},
  });
  const {horsePublicationRequest} = boundary('src/entities/horse-offer/api/horsePublicationClient.ts');
  const previous = global.window; global.window = {location: {origin: 'https://synthetic.invalid'}};
  try {
    const request = () => horsePublicationRequest({userId: U, identityId: I}, 'prepare', {}, new AbortController().signal);
    await assert.rejects(request(), {message: 'location_reselect'});
    response = {status: 409, json: {error: 'refused', code: '22023', message: 'other_rejection'}};
    await assert.rejects(request(), {message: 'details_rejected'});
    response = {status: 503, json: {error: 'outcome_unknown', message: 'horse_location_reselect'}};
    await assert.rejects(request(), {message: 'outcome_unknown'});
  } finally {if (previous === undefined) delete global.window; else global.window = previous;}
});

function fixture() {
  let journal = null, uncertainCancel = false;
  const calls = [];
  const session = new HorsePublicationSession({actor: {userId: U, identityId: I}, offerId: null,
    projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => journal && structuredClone(journal), writeJournal: value => {journal = structuredClone(value);},
    clearJournal: () => {journal = null;}, withLock: async run => run(), canAct: () => true, uuid: () => J,
    digest: async () => assert.fail('no photos'), putPart: async () => assert.fail('no upload'),
    request: async (action, body) => {
      calls.push({action, body});
      if (action === 'prepare') throw Error('location_reselect');
      if (action === 'cancel' && uncertainCancel) throw Error('outcome_unknown');
      assert.equal(action, 'cancel');
      return {schema_version: 1, content_type: 'horse_offer', actor_user_id: U, identity_id: I,
        request_key: J, state: 'cancelled', attempt_id: null, horse_offer_id: null,
        edit_revision: null, slots: [], publication_event_id: null};
    }});
  const d = createListingCreateDraft();
  const content = buildHorseOfferDraftSaveInput({offerType: 'sale', title: 'Synthetic horse', description: 'Synthetic description',
    basicFields: d.horseOfferFields, useFields: d.horseOfferUseFields, disclosureFields: d.horseOfferDisclosureFields,
    priceFields: d.horseOfferPriceFields, locationFields: d.horseOfferLocationFields});
  const input = {content, expectedRevision: null, gallery: [], confirmations: applyHorseOfferPublicationConfirmationGroupChange('sale', true),
    policySnapshot: [{documentId: P, version: '1', contentHash: 'a'.repeat(64), accepted: true},
      {documentId: I, version: '1', contentHash: 'b'.repeat(64), accepted: true}], location: {action: 'clear'}};
  return {session, input, calls, get journal() {return journal;}, set uncertainCancel(value) {uncertainCancel = value;}};
}

test('location refusal retains the exact journal and reaches editing only after confirmed cancel and explicit return', async () => {
  const f = fixture();
  await f.session.start(f.input);
  assert.equal(f.session.getSnapshot().phase, 'needs_attention'); assert.equal(f.session.getSnapshot().message, 'locationReselect');
  const retained = structuredClone(f.journal); assert.ok(retained); assert.deepEqual(f.calls.map(x => x.action), ['prepare']);
  await f.session.reset(); assert.deepEqual(f.journal, retained);
  await f.session.cancel(); assert.equal(f.session.getSnapshot().phase, 'closed');
  let resetKey; await f.session.reset(key => {resetKey = key;});
  assert.equal(resetKey, J); assert.equal(f.session.getSnapshot().phase, 'editing'); assert.equal(f.journal, null);
  assert.deepEqual(f.calls.map(x => x.action), ['prepare', 'cancel']);
  for (const language of ['en', 'et']) {
    assert.ok(catalog[language].locationReselect.includes(catalog[language].cancel));
    assert.ok(catalog[language].locationReselect.includes(catalog[language].returnForm));
  }
});

test('an uncertain cancellation after location refusal never discards the journal or dispatches another prepare', async () => {
  const f = fixture(); await f.session.start(f.input); const retained = structuredClone(f.journal);
  f.uncertainCancel = true; await f.session.cancel(); await f.session.reset();
  assert.equal(f.session.getSnapshot().phase, 'unknown'); assert.deepEqual(f.journal, retained);
  assert.deepEqual(f.calls.map(x => x.action), ['prepare', 'cancel']);
});
