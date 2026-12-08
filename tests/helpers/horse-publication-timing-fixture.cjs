'use strict';
// Real horse session, browser transport, HTTP decoder and multipart state
// machine. Synthetic auth, persistence, codec and network boundaries only.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ts = require('typescript'), {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const {HorsePublicationSession} = require('../../src/entities/horse-offer/model/horsePublicationSession.ts');
const {createListingCreateDraft} = require('../../src/features/listing-create/model/listingCreateDraft.ts');
const {buildHorseOfferDraftSaveInput} = require('../../src/features/listing-create/model/horseOfferDraftSave.ts');
const {applyHorseOfferPublicationConfirmationGroupChange} = require('../../src/features/listing-create/model/horseOfferPublicationGate.ts');
const id = n => `95000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: id(1), identityId: id(2)}, origin = 'https://abcdefghijklmnopqrst.supabase.co';
const clone = value => value == null ? value : structuredClone(value);
const hash = async bytes => createHash('sha256').update(Buffer.from(await bytes.arrayBuffer())).digest('hex');
const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => {let resolve, reject; const promise = new Promise((yes, no) => {resolve = yes; reject = no;}); return {promise, resolve, reject};};
async function until(predicate) {for (let i = 0; i < 1000 && !predicate(); i++) await tick(); assert.ok(predicate(), 'expected stage reached');}

function clientBoundary(fetcher, getSession) {
  const cache = new Map(), overrides = {
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {auth: {getSession}}},
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => true},
    'src/entities/listing/model/privatePublicationUpload.ts': require('../../src/entities/listing/model/privatePublicationUpload.ts'),
  };
  function load(file) {
    file = path.resolve(root, file); const relative = path.relative(root, file).split(path.sep).join('/');
    if (overrides[relative]) return overrides[relative]; if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}}; cache.set(file, module);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
      compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS}}).outputText;
    vm.runInThisContext('(function(module,exports,require,window,fetch){' + code + '\n})', {filename: file})(module, module.exports, name => {
      assert.ok(name.startsWith('.'), 'unexpected dependency ' + name); return load(path.resolve(path.dirname(file), name) + '.ts');
    }, {location: {origin: 'https://synthetic.invalid'}}, fetcher);
    return module.exports;
  }
  return {horse: load('src/entities/horse-offer/api/horsePublicationClient.ts'), parts: load('src/entities/listing/api/publicationJourneyClient.ts')};
}

function draft() {
  const d = createListingCreateDraft(); d.contentType = 'horse_offer'; d.horseOfferType = 'sale';
  d.title.value = 'Private horse title'; d.description.value = 'Private horse description';
  d.horseOfferFields.horseName = 'Synthetic horse'; d.horseOfferFields.birthYear = '2018'; d.horseOfferFields.heightCm = '165.5';
  d.horseOfferLocationFields.specific.cityOrMunicipality = 'Paide';
  d.horseOfferPublicationConfirmations = applyHorseOfferPublicationConfirmationGroupChange('sale', true); return d;
}
const policies = () => [{documentId: id(90), version: '1', contentHash: 'a'.repeat(64), accepted: true},
  {documentId: id(91), version: '1', contentHash: 'b'.repeat(64), accepted: true}];
function input() {
  const d = draft(); return {content: buildHorseOfferDraftSaveInput({offerType: 'sale', title: d.title.value, description: d.description.value,
    basicFields: d.horseOfferFields, useFields: d.horseOfferUseFields, disclosureFields: d.horseOfferDisclosureFields,
    priceFields: d.horseOfferPriceFields, locationFields: d.horseOfferLocationFields}), expectedRevision: null, gallery: [],
    confirmations: d.horseOfferPublicationConfirmations, policySnapshot: policies()};
}
function owner(command, revision) {
  const c = command.content, stamp = '2026-12-08T09:00:00.000Z';
  const value = {content_type: 'horse_offer', content_id: id(3), offer_id: id(3), identity_id: actor.identityId, offer_type: c.offerType,
    status: 'published', market_country_code: 'EE', horse_location_country_code: 'EE', currency: 'EUR', edit_revision: revision,
    image_url: null, published_at: stamp, held_at: null, paused_at: null, closed_at: null, rejected_at: null, archived_at: null,
    active_until: null, created_at: stamp, updated_at: stamp, details: {schema_version: 1, branch: 'specific'}, images: []};
  const fields = {title: 'title', description: 'description', priceAmount: 'price_amount', priceType: 'price_type', horseName: 'horse_name',
    birthYear: 'birth_year', sex: 'sex', breed: 'breed', color: 'color', heightCm: 'height_cm', discipline: 'discipline', trainingLevel: 'training_level',
    suitability: 'suitability', healthNotes: 'health_notes', behaviorNotes: 'behavior_notes', city: 'city', region: 'region',
    locationText: 'location_text', horseLat: 'horse_lat', horseLng: 'horse_lng'};
  for (const [key, dest] of Object.entries(fields)) value[dest] = c[key];
  value.images = command.gallery.map((image, ordinal) => {const url = `/api/v2/horse-owner-media/${id(5)}/${ordinal}`;
    return {id: image.imageId || id(60 + ordinal), url, original_url: url, medium_url: null, thumb_url: null,
      is_primary: image.isPrimary, sort_order: ordinal};});
  value.image_url = value.images.find(image => image.is_primary)?.url || null; return value;
}

function fixture(count = 10) {
  let journal = null, result = null, stored = null, sequence = 100, encodes = 0, clock = 0, allowed = true;
  const calls = [], writes = [], uploaded = new Set(), hooks = {};
  const originals = Array.from({length: count}, (_, i) => new File([('private-photo-' + i).repeat(40)], 'private-' + i + '.jpg', {type: 'image/jpeg'}));
  const receipt = state => ({schema_version: 1, content_type: 'horse_offer', actor_user_id: actor.userId, identity_id: actor.identityId,
    request_key: journal.requestKey, state, attempt_id: id(5), horse_offer_id: id(3), edit_revision: state === 'published' ? '2' : '1',
    publication_event_id: state === 'published' ? id(6) : null, slots: journal.command.gallery.map((image, ordinal) => ({...image, ordinal}))
      .filter(image => image.clientFileId).map(image => ({slot_id: id(20 + image.ordinal), client_file_id: image.clientFileId,
        ordinal: image.ordinal, expected_bytes: image.byteLength, expected_sha256: image.sha256}))});
  const transport = async (url, init) => {
    const action = init.method === 'PUT' ? 'put' : url.split('/').at(-1);
    const body = action === 'put' ? init.body : JSON.parse(init.body);
    calls.push({action, body, signal: init.signal}); clock += 5;
    if (action === 'put') {
      const slot = new URL(url).pathname.split('/').at(-2);
      assert.ok(journal.dispatched.includes(slot), 'dispatch intent persisted before PUT'); uploaded.add(slot);
      await hooks.put?.(); return new Response(null, {status: 200});
    }
    let value;
    if (action === 'prepare') {assert.deepEqual(body, journal.command); result = receipt('prepared'); value = clone(result);}
    else if (action === 'status') value = result ? clone(result) : {schema_version: 1, content_type: 'horse_offer', actor_user_id: actor.userId,
      identity_id: actor.identityId, request_key: body.requestKey, state: 'not_found', attempt_id: null, horse_offer_id: null,
      edit_revision: null, slots: [], publication_event_id: null};
    else if (action === 'publish') {result = receipt('published'); stored = owner(journal.command, result.edit_revision); value = clone(result);}
    else if (action === 'owner-read') value = clone(stored);
    else if (action === 'cancel') {result = result?.state === 'published' ? result : receipt('cancelled'); value = clone(result);}
    else if (action === 'image-prepare' || action === 'image-verify') {
      const slot = result.slots.find(item => item.slot_id === body.slotId);
      assert.ok(slot); assert.equal(body.requestKey, slot.client_file_id);
      if (uploaded.has(slot.slot_id)) value = {kind: 'ready', receipt: {schema_version: 1, attempt_id: id(5), slot_id: slot.slot_id,
        receipt_id: id(7), job_id: id(8), pipeline_version: 'listing-web-v1'}};
      else if (action === 'image-verify') value = {kind: 'needs_attention', reason: 'pending'};
      else value = {kind: 'part', attemptId: id(5), slotId: slot.slot_id, upload: {
        url: `${origin}/storage/v1/s3/listing-publication-private/v1/${id(5)}/${slot.slot_id}/source.upload?partNumber=1&uploadId=private-capability`,
        headers: {'content-type': 'application/octet-stream'}, expiresAt: Date.now() + 60000, expectedBytes: slot.expected_bytes, sha256: slot.expected_sha256}};
    } else throw Error('Unexpected request ' + action);
    const override = await hooks[action]?.(body); if (override instanceof Response) return override;
    return Response.json(value, {headers: {'Server-Timing': 'gate;dur=2.0, owner_rpc;dur=3.0, total;dur=5.0'}});
  };
  const clients = clientBoundary(transport, async () => {clock++; await hooks.auth?.();
    return {data: {session: {user: {id: actor.userId}, access_token: 'private-token'}}, error: null};});
  const deps = {actor, offerId: null, projectOrigin: origin, withLock: async work => work(), uuid: () => id(sequence++), timingClock: () => clock,
    canAct: () => allowed, digest: async bytes => {clock++; return hash(bytes);},
    preparePhoto: async (bytes, signal, trace) => {encodes++; const end = trace?.begin('encode'); clock += 10;
      try {await hooks.codec?.(bytes, signal, trace); return {bytes: new Blob(['web:' + await hash(bytes)]), recipe: 'webp-2048-q90-v1'};}
      finally {end?.();}},
    readJournal: () => clone(journal), writeJournal: value => {journal = clone(value); writes.push(clone(value)); clock++;},
    clearJournal: () => {journal = null;}, putPart: clients.parts.putPublicationPart,
    request: (action, body, signal, timing) => clients.horse.horsePublicationRequest(actor, action, body, signal, timing)};
  const value = input(); value.gallery = originals.map((file, ordinal) => ({file, isPrimary: ordinal === 0}));
  return {originals, deps, calls, writes, hooks, clients, input: value, session: new HorsePublicationSession(deps),
    advance: amount => {clock += amount;}, get clock() {return clock;}, get encodes() {return encodes;},
    get journal() {return journal;}, set journal(value) {journal = clone(value);}, get stored() {return stored;}, set stored(value) {stored = value;},
    get result() {return result;}, set result(value) {result = value;}, set allowed(value) {allowed = value;}};
}
module.exports = {fixture, draft, policies, actor, id, hash, until, tick, deferred, clientBoundary};
