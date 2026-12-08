'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {createFixture, nodes} = require('./helpers/horse-publication-timing-create-fixture.cjs');
const {id, actor, until, tick, deferred} = require('./helpers/horse-publication-timing-fixture.cjs');
const {PublicationPhotoPreparationQueue} = require('../src/entities/listing/model/publicationPhotoPreparationQueue.ts');
const settle = async () => {for (let i = 0; i < 4; i++) await tick();};

for (const revoke of ['user', 'identity', 'mode', 'selection', 'readiness']) test('horse form immediately fences optional photo completion for ' + revoke + ' before effect cleanup', async () => {
  const gate = deferred(); let signal;
  await createFixture(async h => {
    assert.equal(h.f.encodes, 1); assert.equal(h.hashes, 0); assert.equal(h.ids, 0);
    const session = h.action().session, changes = {};
    if (revoke === 'user') changes.userId = id(99);
    if (revoke === 'identity') changes.entry = {...h.props.entry, actor: {...actor, identityId: id(98)}};
    if (revoke === 'mode') h.form.contentType = 'ordinary';
    if (revoke === 'selection') h.form.files = [];
    if (revoke === 'readiness') h.allowed = false;
    h.renderBeforeEffects(changes); assert.equal(signal.aborted, false, 'the old native call has deliberately not received cleanup');
    gate.resolve(); await settle();
    assert.equal(h.f.encodes, 1, 'a stale queued photo must not enter the codec');
    assert.equal(h.hashes, 0); assert.equal(h.ids, 0); assert.equal(h.f.calls.length, 0); assert.equal(h.f.journal, null);
    const stop = session.beginTiming('start', h.f.originals); stop('refused');
    const report = session.getTimingSnapshot(); if (report) assert.equal(report.photoPreparation.atStart.ready, 0);
  }, {count: 2, beforeMount: ({f}) => {f.hooks.codec = (_bytes, received) => {signal = received; return gate.promise;};}});
});

for (const revoke of ['user', 'identity', 'mode', 'selection', 'readiness']) test('horse form waiting behind a prior codec cannot dispatch after ' + revoke + ' changes before effect cleanup', async () => {
  const gate = deferred(); let previous;
  await createFixture(async h => {
    assert.equal(h.f.encodes, 1, 'only the prior mode has entered the codec'); const changes = {};
    if (revoke === 'user') changes.userId = id(99);
    if (revoke === 'identity') changes.entry = {...h.props.entry, actor: {...actor, identityId: id(98)}};
    if (revoke === 'mode') h.form.contentType = 'ordinary';
    if (revoke === 'selection') h.form.files = [];
    if (revoke === 'readiness') h.allowed = false;
    h.renderBeforeEffects(changes); gate.resolve(); await previous; await settle();
    assert.equal(h.f.encodes, 1, 'fresh authority is checked when the waiting lane job actually starts');
    assert.equal(h.hashes, 0); assert.equal(h.ids, 0); assert.equal(h.f.calls.length, 0); assert.equal(h.f.journal, null);
  }, {count: 2, beforeMount: ({f, lane}) => {
    f.hooks.codec = () => gate.promise;
    previous = lane.preparePhoto(new Blob(['prior mode bytes']), new AbortController().signal);
  }});
});

test('horse form suppresses warm-up outside horse mode and starts it only once when that mode becomes active', async () => {
  await createFixture(async h => {
    assert.equal(h.f.encodes, 0); assert.equal(h.f.calls.length, 0); assert.equal(h.hashes, 0);
    h.form.contentType = 'horse_offer'; h.rerender(); await h.h.flush();
    assert.equal(h.f.encodes, 1); assert.equal(h.hashes, 0); assert.equal(h.ids, 0); assert.equal(h.f.journal, null);
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    assert.equal(h.action().view.phase, 'published'); assert.equal(h.f.encodes, 1);
  }, {beforeMount: ({form}) => {form.contentType = 'ordinary';}});
});

test('horse form mode cleanup aborts its optional work while the shared ordinary lane waits for native completion', async () => {
  const gate = deferred(); let signal, running = 0, peak = 0;
  await createFixture(async h => {
    const old = h.action().session; assert.equal(h.f.encodes, 1);
    h.form.contentType = 'ordinary'; h.rerender(); await h.h.flush(); assert.equal(signal.aborted, true);
    const ordinary = new PublicationPhotoPreparationQueue({digest: h.f.deps.digest, preparePhoto: h.props.publication.prepareLocalPhoto});
    try {
      ordinary.warm([h.f.originals[0]]); await settle(); assert.equal(h.f.encodes, 1);
      gate.resolve(); await until(() => h.f.encodes === 2); await settle();
      assert.equal(peak, 1); assert.equal(ordinary.inspect(h.f.originals).atStart.ready, 1);
      const stop = old.beginTiming('start', h.f.originals); stop('refused');
      assert.equal(old.getTimingSnapshot().photoPreparation.atStart.ready, 0);
      assert.equal(h.f.calls.length, 0); assert.equal(h.f.journal, null);
    } finally {ordinary.clear();}
  }, {beforeMount: ({f}) => {f.hooks.codec = async (_bytes, received) => {
    running++; peak = Math.max(peak, running);
    if (f.encodes === 1) {signal = received; await gate.promise;} running--;
  };}});
});

test('horse form unmount aborts one optional native call and prevents queued work or late evidence', async () => {
  const gate = deferred(); let signal;
  await createFixture(async h => {
    const session = h.action().session; h.h.close(); assert.equal(signal.aborted, true);
    gate.resolve(); await settle(); assert.equal(h.f.encodes, 1); assert.equal(session.getTimingSnapshot(), null);
    assert.equal(h.hashes, 0); assert.equal(h.ids, 0); assert.equal(h.f.calls.length, 0); assert.equal(h.f.journal, null);
  }, {count: 2, beforeMount: ({f}) => {f.hooks.codec = (_bytes, received) => {signal = received; return gate.promise;};}});
});

test('ordinary permission passed by the actual shared form revokes old mode, selection and actor callbacks before child cleanup', async () => {
  for (const reason of ['mode', 'selection', 'user', 'identity', 'readiness']) {
    await createFixture(async h => {
      const permission = nodes(h.h.current).find(node => node.type === 'OrdinaryPublicationAction').props.canWarmPhoto;
      assert.equal(permission(h.f.originals[0]), true); const changes = {};
      if (reason === 'mode') h.form.contentType = 'horse_offer';
      if (reason === 'selection') h.form.files = [];
      if (reason === 'user') changes.userId = id(99);
      if (reason === 'identity') changes.entry = {...h.props.entry, actor: {...actor, identityId: id(98)}};
      if (reason === 'readiness') h.allowed = false;
      h.renderBeforeEffects(changes); assert.equal(permission(h.f.originals[0]), false, reason);
      assert.equal(h.f.encodes, 0); assert.equal(h.f.calls.length, 0); assert.equal(h.hashes, 0);
    }, {beforeMount: ({form}) => {form.contentType = 'ordinary';}});
  }
});
