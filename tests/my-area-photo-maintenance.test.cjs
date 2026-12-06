'use strict';
// Actual controller, strict response parsers and diagnostics. Remote results
// and browser availability are synthetic; no production cleanup is executed.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const root = path.resolve(__dirname, '..'), modules = new Map();
function load(name) {
  const file = path.resolve(root, name);
  assert.ok(file.startsWith(root + path.sep));
  if (modules.has(file)) return modules.get(file).exports;
  const module = {exports: {}}; modules.set(file, module);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
    compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS}}).outputText;
  vm.runInThisContext('(function(module,exports,require){' + code + '\n})', {filename: file})
    (module, module.exports, spec => {
      assert.ok(spec.startsWith('.'), 'No external service dependency: ' + spec);
      return load(path.resolve(path.dirname(file), spec + '.ts'));
    });
  return module.exports;
}
const {maintainListingPhotos, MAX_PHOTO_MAINTENANCE_PASSES} = load('src/features/my-area/model/photoMaintenance.ts');
const {PublicationRecoveryError} = load('src/entities/listing/model/publicationRecovery.ts');
const reportFixture = require('./fixtures/upload-cleanup-runtime-report.json');
const summary = (pending = 0, extra = {}) => ({schema_version: 1, pending, blocked: 0,
  needs_attention: 0, oldest_pending_seconds: 900, reserved_bytes: 256 * 1024 * 1024, ...extra});
function result(pending, confirmed = 0, stop = {scope: 'account', stage: 'pass', outcome: 'complete'}) {
  return {schema_version: 1, summary: summary(pending), cleanup: {...structuredClone(reportFixture),
    confirmed: {source: confirmed, terminal: 0, total: confirmed}, stop,
    events: confirmed ? [{scope: 'source', stage: 'record', outcome: 'recorded_deleted', elapsedMs: 1}] : []}};
}
const deferred = () => {let resolve; const promise = new Promise(done => {resolve = done;}); return {promise, resolve};};
function fixture(initial, replies = []) {
  const f = {calls: [], views: [], canWrite: true, controller: new AbortController()};
  f.dependencies = {
    read: async signal => {f.calls.push('read'); assert.equal(signal, f.controller.signal); return initial;},
    continue: async signal => {
      f.calls.push('continue'); assert.equal(signal, f.controller.signal);
      assert.ok(replies.length, 'Unexpected automatic repeat');
      const next = replies.shift(); return typeof next === 'function' ? next() : next;
    },
    available: () => f.canWrite,
  };
  f.run = () => maintainListingPhotos(f.dependencies, f.controller.signal, value => f.views.push(value));
  f.last = () => f.views.at(-1);
  return f;
}

test('no pending work remains quiet even when legacy retained bytes are nonzero', async () => {
  const f = fixture(summary()); await f.run();
  assert.deepEqual(f.calls, ['read']); assert.equal(f.last().phase, 'done');
  assert.equal(f.last().summary.reserved_bytes, 256 * 1024 * 1024);
});
test('pending work advances once and uses the fresh server summary to finish', async () => {
  const f = fixture(summary(12), [result(0, 12)]); await f.run();
  assert.deepEqual(f.calls, ['read', 'continue']); assert.equal(f.last().phase, 'done');
  assert.equal(f.last().cleanup.confirmed.total, 12); assert.equal(f.last().summary.pending, 0);
});
test('only confirmed clean progress permits a further bounded pass', async () => {
  const f = fixture(summary(24), [result(4, 20, {scope: 'account', stage: 'pass', outcome: 'object_limit'}), result(0, 4)]);
  await f.run(); assert.deepEqual(f.calls, ['read', 'continue', 'continue']);
  assert.equal(f.last().phase, 'done');
});
test('one visit stops at three passes even if concurrent pending work keeps growing', async () => {
  const f = fixture(summary(50), [result(60, 20), result(70, 20), result(80, 20)]);
  await f.run(); assert.equal(MAX_PHOTO_MAINTENANCE_PASSES, 3);
  assert.equal(f.calls.filter(c => c === 'continue').length, 3); assert.equal(f.last().phase, 'attention');
  assert.equal(f.last().summary.pending, 80);
});
test('zero confirmed progress is a stopping point, never a polling loop', async () => {
  const f = fixture(summary(12), [result(12)]); await f.run();
  assert.deepEqual(f.calls, ['read', 'continue']); assert.equal(f.last().phase, 'attention');
});
test('earlier progress never hides a later uncertain or rejected worker operation', async () => {
  for (const [stage, outcome] of [['claim', 'transport_unknown'], ['delete', 'work_deadline'],
    ['record', 'record_deadline'], ['record', 'http_rejected'], ['absence', 'present'],
    ['lease', 'lease_rejected'], ['record', 'recorded_retry_wait']]) {
    const f = fixture(summary(12), [result(11, 1, {scope: 'source', stage, outcome})]);
    await f.run(); assert.deepEqual(f.calls, ['read', 'continue'], outcome);
    assert.equal(f.last().phase, 'attention'); assert.equal(f.last().cleanup.stop.outcome, outcome);
  }
});
test('blocked or attention-only counters are not treated as executable pending work', async () => {
  for (const extra of [{blocked: 1}, {needs_attention: 2}]) {
    const f = fixture(summary(0, extra)); await f.run();
    assert.deepEqual(f.calls, ['read']); assert.equal(f.last().phase, 'attention');
  }
});
test('another tab holding the lock, offline state or hidden page allows only the initial read', async () => {
  const f = fixture(summary(12)); f.canWrite = false; await f.run();
  assert.deepEqual(f.calls, ['read']); assert.equal(f.last().phase, 'paused');
});
test('availability is checked again after progress before another mutation', async () => {
  const f = fixture(summary(12), [() => {f.canWrite = false; return result(11, 1);}]);
  await f.run(); assert.deepEqual(f.calls, ['read', 'continue']); assert.equal(f.last().phase, 'paused');
});
test('lost final response preserves finite evidence and never repeats automatically', async () => {
  const proof = result(11, 1).cleanup;
  const f = fixture(summary(12), [() => {throw new PublicationRecoveryError('outcome_unknown',
    {code: 'service_unavailable', stage: 'status', httpStatus: 503, cleanupReport: proof});}]);
  await f.run(); assert.deepEqual(f.calls, ['read', 'continue']); assert.equal(f.last().phase, 'error');
  assert.equal(f.last().summary.pending, 12); // Last known preflight, not invented new state.
  assert.deepEqual(f.last().failure.cleanupReport, proof);
});
test('malformed reads and continuation envelopes cannot authorize additional work', async () => {
  for (const initial of [null, {...summary(12), pending: -1}, {...summary(12), token: 'private'}]) {
    const f = fixture(initial); await f.run();
    assert.deepEqual(f.calls, ['read']); assert.equal(f.last().failure.code, 'invalid_response');
  }
  const f = fixture(summary(12), [{...result(11, 1), summary: {...summary(11), token: 'private'}}]);
  await f.run(); assert.deepEqual(f.calls, ['read', 'continue']);
  assert.equal(f.last().failure.code, 'invalid_response'); assert.ok(!JSON.stringify(f.last()).includes('private'));
});
test('initial read failure is finite and cannot start cleanup', async () => {
  const f = fixture(summary(12)); f.dependencies.read = async () => {f.calls.push('read'); throw Error('private upstream token');};
  await f.run(); assert.deepEqual(f.calls, ['read']); assert.equal(f.last().phase, 'error');
  assert.deepEqual(f.last().failure, {code: 'unknown', stage: 'status'});
  assert.ok(!JSON.stringify(f.last()).includes('private'));
});
test('an aborted visit never starts a read', async () => {
  const f = fixture(summary(12)); f.controller.abort(); await f.run();
  assert.deepEqual(f.calls, []); assert.deepEqual(f.views, []);
});
test('identity change while reading suppresses both continuation and stale UI updates', async () => {
  const f = fixture(summary(12)), read = deferred();
  f.dependencies.read = async () => {f.calls.push('read'); return read.promise;};
  const pending = f.run(); assert.equal(f.last().phase, 'reading');
  f.controller.abort(); const count = f.views.length; read.resolve(summary(12)); await pending;
  assert.deepEqual(f.calls, ['read']); assert.equal(f.views.length, count);
});
test('navigation while a mutation is in flight cannot replay or publish a stale completion', async () => {
  const response = deferred(), f = fixture(summary(12), [() => response.promise]);
  const pending = f.run(); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(f.calls, ['read', 'continue']); assert.equal(f.last().phase, 'working');
  f.controller.abort(); const count = f.views.length; response.resolve(result(11, 1)); await pending;
  assert.equal(f.views.length, count); assert.deepEqual(f.calls, ['read', 'continue']);
});
