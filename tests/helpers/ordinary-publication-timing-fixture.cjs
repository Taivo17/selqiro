'use strict';
// Real ordinary session, browser auth/HTTP adapter, parser, journal and upload
// state machine. Only the codec, local persistence and network boundary are fake.
const assert = require('node:assert/strict'), {createHash} = require('node:crypto');
const {OrdinaryPublicationSession} = require('../../src/features/listing-create/model/ordinaryPublicationSession.ts');
const {clientBoundary, id, actor, until, tick, deferred} = require('./service-publication-timing-fixture.cjs');
const origin = 'https://abcdefghijklmnopqrst.supabase.co';
const stamp = '2026-12-08T09:00:00.000000Z';
const clone = value => value == null ? value : structuredClone(value);
const sale = {version: 1, transaction_kind: 'sale', rental_period: null};
const hash = async bytes => createHash('sha256').update(Buffer.from(await bytes.arrayBuffer())).digest('hex');
const listing = () => ({basics: {title: 'Private ordinary title', description: 'Private ordinary description', condition: 'used'},
  price: {kind: 'fixed', amount: '20', currency: 'EUR'}, category_path: ['electronics', 'computers'],
  location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null},
  attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''},
  details: {}, language: 'et'});

function fixture(count = 10) {
  let journal = null, savedSnapshot = null, published = false, sequence = 100, encodes = 0, clock = 0;
  const calls = [], writes = [], uploaded = new Set(), hooks = {};
  const originals = Array.from({length: count}, (_, i) => new File([('private-photo-' + i).repeat(40)], 'private-' + i + '.jpg', {type: 'image/jpeg'}));
  const receipt = () => ({schema_version: 1, attempt_id: id(5), request_key: journal.requestKey,
    actor_user_id: actor.userId, identity_id: actor.identityId, listing_id: '13', state: 'published',
    published_at: stamp, content_deleted: false, files_remaining: count});
  const snapshot = () => ({...clone(savedSnapshot), ...(published ? {state: 'published', payload: null} : {})});
  const transport = async (url, init) => {
    const action = init.method === 'PUT' ? 'put' : url.split('/').at(-1);
    const body = action === 'put' ? init.body : JSON.parse(init.body);
    calls.push({action, body, signal: init.signal}); clock += 5;
    if (action === 'put') {
      const slot = new URL(url).pathname.split('/').at(-2);
      assert.ok(journal.dispatched.includes(slot), 'dispatch intent persisted before PUT');
      uploaded.add(slot); await hooks.put?.(); return new Response(null, {status: 200});
    }
    let value;
    if (action === 'prepare-with-terms') {
      assert.equal(body.requestKey, journal.requestKey);
      savedSnapshot = {schema_version: 2, attempt_id: id(5), request_key: body.requestKey,
        actor_user_id: actor.userId, identity_id: actor.identityId, state: 'open', created_at: stamp,
        expires_at: '2026-12-15T09:00:00.000000Z', payload: {version: 1, ...clone(body.listing)}, terms: clone(body.terms),
        slots: body.images.map((image, ordinal) => ({slot_id: id(20 + ordinal), ordinal,
          client_file_id: image.client_file_id, expected_bytes: image.byte_length, expected_sha256: image.sha256}))};
      value = snapshot();
    } else if (action === 'status') value = {schema_version: 3, snapshot: snapshot(), receipt: published ? receipt() : null, intent_closed: false};
    else if (action === 'publish') {published = true; value = {...receipt(), replayed: false};}
    else if (action === 'image-prepare' || action === 'image-verify') {
      const slot = savedSnapshot.slots.find(item => item.slot_id === body.slotId);
      assert.ok(slot); assert.equal(body.requestKey, slot.client_file_id);
      if (uploaded.has(slot.slot_id)) value = {kind: 'ready', receipt: {schema_version: 1, attempt_id: id(5),
        slot_id: slot.slot_id, receipt_id: id(7), job_id: id(8), pipeline_version: 'listing-web-v1'}};
      else {assert.equal(action, 'image-prepare'); value = {kind: 'part', attemptId: id(5), slotId: slot.slot_id, upload: {
        url: `${origin}/storage/v1/s3/listing-publication-private/v1/${id(5)}/${slot.slot_id}/source.upload?partNumber=1&uploadId=private-capability`,
        headers: {'content-type': 'application/octet-stream'}, expiresAt: Date.now() + 60000,
        expectedBytes: slot.expected_bytes, sha256: slot.expected_sha256}};}
    } else throw Error('Unexpected request ' + action);
    const override = await hooks[action]?.(body); if (override instanceof Response) return override;
    return Response.json(value, {headers: {'Server-Timing': 'gate;dur=2.0, owner_rpc;dur=3.0, total;dur=5.0'}});
  };
  const clients = clientBoundary(transport, async () => {
    clock += 1; await hooks.auth?.(); return {data: {session: {user: {id: actor.userId}, access_token: 'private-token'}}, error: null};
  });
  const deps = {actor, projectOrigin: origin, withLock: async work => work(), uuid: () => id(sequence++), timingClock: () => clock,
    digest: async bytes => {clock += 1; return hash(bytes);},
    preparePhoto: async (bytes, signal, trace) => {encodes++; clock += 10; await hooks.codec?.(bytes, signal, trace);
      return {bytes: new Blob(['web:' + await hash(bytes)]), recipe: 'webp-2048-q90-v1'};},
    readJournal: () => clone(journal), writeJournal: value => {journal = clone(value); writes.push(clone(value));},
    clearJournal: () => {journal = null;}, putPart: clients.parts.putPublicationPart,
    request: (action, body, signal, timing) => clients.parts.publicationJourneyRequest(actor, action, body, signal, timing)};
  return {originals, deps, calls, writes, hooks, clients, session: new OrdinaryPublicationSession(deps),
    input: listing(), terms: sale, advance: amount => {clock += amount;},
    get clock() {return clock;}, get encodes() {return encodes;}, get journal() {return journal;},
    set journal(value) {journal = clone(value);}, set published(value) {published = value;}};
}
module.exports = {fixture, listing, sale, actor, id, hash, until, tick, deferred, clientBoundary};
