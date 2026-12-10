// Real React/create form/draft entry/horse hook/session. Only transport,
// policies and profile defaults are synthetic; no production client is used.
import React, {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {renderToStaticMarkup} from 'react-dom/server';
import ListingCreateIdentityForm from '../../src/features/listing-create/components/ListingCreateIdentityForm';
import {ListingCreateDrafts} from '../../src/features/listing-create/model/listingCreateDrafts';
import {createListingCreateDraft} from '../../src/features/listing-create/model/listingCreateDraft';
import {buildHorseOfferDraftSaveInput} from '../../src/features/listing-create/model/horseOfferDraftSave';
import {applyHorseOfferPublicationConfirmationGroupChange} from '../../src/features/listing-create/model/horseOfferPublicationGate';
import {bindHorsePrepare} from '../../src/entities/horse-offer/model/publication';
import {bindFilePreparations} from '../../src/entities/listing/model/publicationFilePreparation';
import {horsePublicationStorageKey} from '../../src/features/horse-publication/model/useHorsePublication';
import {restoredOfferLocationDraft} from '../../src/entities/location/model/offerLocation';

const id = n => '96000000-0000-4000-8000-' + String(n).padStart(12, '0');
const actor = Object.freeze({userId: id(1), identityId: id(2)});
// Isolate the single-page UI contract from browser lock scheduling during
// StrictMode's deliberate effect replay. Exact-journal guards remain real.
Object.defineProperty(navigator, 'locks', {configurable: true, value: {
  request: async (_key, _options, callback) => callback({}),
}});
const params = new URLSearchParams(location.search);
const empty = params.has('empty'), retained = params.has('retained');
let releaseStatus, state = 'prepared', gate = new Promise(resolve => {releaseStatus = resolve;});
const draft = createListingCreateDraft();
draft.horseOfferFields.horseName = 'Synthetic horse';
draft.horseOfferFields.birthYear = '2018';
draft.horseOfferLocationFields.specific.cityOrMunicipality = 'Tarbja';
draft.horseOfferLocationFields.specific.region = 'Järva maakond';
const content = buildHorseOfferDraftSaveInput({
  offerType: 'sale', title: 'hobutest', description: 'Sünteetiline pooleli hobusekuulutus',
  basicFields: draft.horseOfferFields, useFields: draft.horseOfferUseFields,
  disclosureFields: draft.horseOfferDisclosureFields, priceFields: draft.horseOfferPriceFields,
  locationFields: draft.horseOfferLocationFields,
});
const preparation = bindFilePreparations([0, 1].map(n => ({
  version: 1, clientFileId: id(10 + n), recipe: 'webp-2048-q90-v1',
  originalBytes: 128, originalSha256: String(n + 1).repeat(64),
  uploadBytes: 64, uploadSha256: String(n + 3).repeat(64),
})));
const command = bindHorsePrepare({
  expectedUserId: actor.userId, expectedIdentityId: actor.identityId, requestKey: id(3),
  offerId: null, expectedRevision: null, content,
  gallery: preparation.map((photo, n) => ({
    clientFileId: photo.clientFileId, byteLength: photo.uploadBytes, sha256: photo.uploadSha256, isPrimary: n === 0,
  })),
  confirmations: applyHorseOfferPublicationConfirmationGroupChange('sale', true),
  policySnapshot: [0, 1].map(n => ({documentId: id(40 + n), version: '1', contentHash: 'a'.repeat(64), accepted: true})),
}, actor, null);
const journal = {version: 1, requestKey: command.requestKey, command, attemptId: id(4), preparation, dispatched: [id(20)]};
const key = horsePublicationStorageKey(actor, null), originalJournal = JSON.stringify(journal);
localStorage.clear();
if (!empty) localStorage.setItem(key, originalJournal);

const prohibited = action => {fixture.prohibited.push(action); throw Error('Unexpected synthetic write: ' + action);};
const drafts = new ListingCreateDrafts(actor.userId, {
  actor: async () => actor, create: () => prohibited('legacy-create'), update: () => prohibited('legacy-update'),
});
const entry = drafts.forActor(actor);
if (retained) {
  entry.change(0, 'title', {value: 'Teine tavakuulutus', source: 'user'});
  entry.change(0, 'description', {value: 'See mustand peab alles jääma.', source: 'user'});
  entry.change(0, 'ordinaryFields', current => ({...current, currencyInput: 'USD', amountInput: '17'}));
  entry.changeOrdinaryLocation(0, restoredOfferLocationDraft(null, {country: 'Eesti', city: 'Tartu'}));
  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR00AAAAASUVORK5CYII='), c => c.charCodeAt(0));
  entry.change(0, 'files', [new File([png], 'ordinary.png', {type: 'image/png'})]);
}
const originalValue = entry.getSnapshot().value;
const ordinarySession = {
  view: {phase: 'editing'}, rejectedLocationCommand: () => null, rejectedPreparationRequestKey: () => null,
  warmPhotos(files, canWarm) {
    fixture.warmCalls++; fixture.warmPermission = canWarm;
    for (const file of files) if (canWarm?.(file)) fixture.warmAllowed++;
  },
  pausePhotoPreparation() {}, releasePhotoCapture() {},
  start: () => prohibited('ordinary-start'), resume: () => prohibited('ordinary-resume'),
};
const publication = {
  actor, enabled: true, contextReady: true, contextError: null, view: ordinarySession.view,
  canAct: expected => expected.userId === actor.userId && expected.identityId === actor.identityId,
  ownsForm: expected => expected.userId === actor.userId && expected.identityId === actor.identityId,
  session: {current: ordinarySession}, epoch: {current: 0}, retryContext() {}, rejectContext() {},
  prepareLocalPhoto: () => prohibited('local-photo'), canDownloadTiming: () => false,
};
export const fixture = {
  calls: [], prohibited: [], defaultReads: 0, policyReads: 0, warmCalls: 0, warmAllowed: 0, warmPermission: null,
  actor, initialMarkup: '', originalJournal, key,
  journal: () => localStorage.getItem(key),
  draftUnchanged: () => entry.getSnapshot().value === originalValue,
  snapshot: () => {
    const value = entry.getSnapshot().value;
    return {contentType: value.contentType, title: value.title.value, description: value.description.value,
      currency: value.ordinaryFields.currencyInput, city: value.ordinaryLocation.placeQuery,
      files: value.files.map(file => ({name: file.name, size: file.size, type: file.type}))};
  },
  releaseStatus: () => {releaseStatus();},
  readDefault: async () => {fixture.defaultReads++; return null;},
  policies: async () => {fixture.policyReads++; return [{
    policyKey: 'marketplace-general', policyDocumentId: id(50), policyVersion: '1', contentHash: 'b'.repeat(64),
    accepted: true, title: 'Sünteetilised reeglid', summary: 'Test', bodyText: 'Test', locale: 'et-EE',
  }];},
  request: async (bound, action, body, signal) => {
    if (JSON.stringify(bound) !== JSON.stringify(actor)) throw Error('Wrong actor');
    fixture.calls.push({action, body: structuredClone(body)});
    if (action === 'status') await gate;
    if (signal.aborted) throw Error('context_changed');
    if (action === 'image-verify') return {kind: 'needs_attention', reason: 'pending'};
    if (action === 'cancel') state = 'cancelled';
    else if (action !== 'status') return prohibited(action);
    const current = JSON.parse(localStorage.getItem(key));
    return {schema_version: 1, content_type: 'horse_offer', actor_user_id: actor.userId, identity_id: actor.identityId,
      request_key: current.requestKey, state, attempt_id: current.attemptId, horse_offer_id: id(5),
      edit_revision: '1', publication_event_id: null,
      slots: current.command.gallery.map((image, ordinal) => ({
        slot_id: id(20 + ordinal), client_file_id: image.clientFileId, ordinal,
        expected_bytes: image.byteLength, expected_sha256: image.sha256,
      }))};
  },
  put: () => prohibited('SOURCE-PUT'),
  replaceWithNewer: () => {
    const next = structuredClone(journal);
    next.requestKey = id(80); next.command.requestKey = id(80); next.attemptId = id(81);
    localStorage.setItem(key, JSON.stringify(next)); return JSON.stringify(next);
  },
  showRetainedOperation: () => {
    localStorage.setItem(key, originalJournal);
    window.dispatchEvent(new StorageEvent('storage', {key, newValue: originalJournal}));
  },
  canWarmRetainedPhoto: () => !!fixture.warmPermission?.(originalValue.files[0]),
};

const element = () => <ListingCreateIdentityForm userId={actor.userId} entry={entry} publication={publication} />;
fixture.initialMarkup = renderToStaticMarkup(element());
const root = createRoot(document.getElementById('root'));
let generation = 0;
const mount = () => root.render(<StrictMode key={generation}>{element()}</StrictMode>);
fixture.remount = () => {generation++; mount();};
window.__horseRecovery = fixture;
mount();
