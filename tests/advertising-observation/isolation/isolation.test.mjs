import test, {after, before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {prepare} from './stage.mjs';
import {decode, run} from './supervisor.mjs';

let build;
before(() => {build = prepare();});
after(() => build?.remove());

const trace = ['take','read','dns','read','https','read'];
const expected = (reason, count = 6, redirectCount = 0) => ({
  result:{reason, redirectCount, publishable:false, canNavigate:false},
  steps:trace.slice(0, count),
});
const plain = expected('manual_review_required');
const ask = (name, timeout) => run(build.directory, Buffer.from(name+'\n'), timeout);
const success = record => ({dispatched:true, failure:null, record});

for (const [name, result] of Object.entries({
  plain, active:expected('active_content'), meta:expected('html_redirect'), invalid:expected('invalid_html'),
  sameOrigin:expected('redirect_checks_required',6,1), crossOrigin:expected('origin_changed'),
  loop:expected('redirect_loop'), changed:expected('authority_changed'),
  revoked:expected('authority_changed',4), expired:expected('reservation_required',1),
  denied:expected('reservation_required',1), interrupted:expected('interrupted',3),
})) {
  test('isolated observation: '+name, async () => {
    assert.deepEqual(await ask(name), success(result));
  });
}

test('the parent environment and Node options do not reach the child', async () => {
  // Synthetic values only. The child checks the entire environment allowlist
  // before reporting ready. These options would also prevent native startup.
  const key = 'SELQIRO_OFFLINE_TEST_SENTINEL';
  const options = process.env.NODE_OPTIONS;
  const previous = process.env[key];
  try {
    process.env[key] = 'parent-only-test';
    process.env.NODE_OPTIONS = '--no-addons';
    assert.deepEqual(await ask('plain'), success(plain));
  } finally {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
    if (options === undefined) delete process.env.NODE_OPTIONS;
    else process.env.NODE_OPTIONS = options;
  }
});

test('missing native enforcement stops before dispatch', async () => {
  const filter = join(build.directory, 'lockdown.node');
  renameSync(filter, filter+'.disabled');
  try {
    assert.deepEqual(await ask('plain'), {dispatched:false, record:null, failure:'stopped'});
  } finally {
    renameSync(filter+'.disabled', filter);
  }
});

test('the direct observer cannot be called with a URL, a second job or malformed bytes', async () => {
  for (const input of ['', 'plain', 'plain\nplain\n', 'plain\0\n', 'plain\r\n', 'https://shop.example.com/offer\n',
    'constructor\n', 'x'.repeat(33), Buffer.from([255,10])]) {
    const reply = await run(build.directory, Buffer.from(input));
    assert.deepEqual(reply, {dispatched:true, record:null, failure:'protocol'});
  }
  assert.throws(() => run(build.directory, Buffer.alloc(65)), /invalid_test_input/);
});

test('the supervisor accepts only a complete canonical record with both permissions denied', () => {
  const valid = JSON.stringify(plain)+'\n';
  assert.deepEqual(decode(Buffer.from(valid)), plain);
  for (const candidate of [
    '', valid.trim(), valid+valid, valid.replace('false','true'), valid.replace('false}', 'true}'),
    valid.replace(':0,', ':1,'), valid.replace('manual_review_required','unknown'),
    valid.replace('"dns"', '"https"'), valid.replace('"reason":','"reason":"other","reason":'),
    valid.replace('"steps"', '"url":"https://shop.example.com","steps"'), 'x'.repeat(257),
  ]) assert.equal(decode(Buffer.from(candidate)), null);
});

// Inject faults only into a private disposable copy, never the source tree.
async function withFault(before, after, check) {
  const path = join(build.directory, 'worker.cjs');
  const original = readFileSync(path, 'utf8');
  const fault = original.replace(before, after);
  assert.notEqual(fault, original);
  writeFileSync(path, fault);
  try {await check();} finally {writeFileSync(path, original);}
}

test('the worker withholds readiness if the native initializer did not enforce the policy', async () => {
  await withFault("module.require('./lockdown.node')", '() => process.exit(0)', async () => {
    assert.deepEqual(await ask('plain'), {dispatched:false, record:null, failure:'stopped'});
  });
});

async function replaceObservation(replacement, check) {
  const marker = 'const record = JSON.stringify';
  await withFault(marker, replacement+'\n  '+marker, check);
}

test('a process stalled after dispatch is killed and never retried', async () => {
  await replaceObservation('Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);', async () => {
    assert.deepEqual(await ask('plain', 1200), {dispatched:true, record:null, failure:'timeout'});
  });
});

test('excessive output is discarded even after a valid readiness signal', async () => {
  await replaceObservation("fs.writeSync(1,'x'.repeat(257));", async () => {
    assert.deepEqual(await ask('plain'), {dispatched:true, record:null, failure:'overflow'});
  });
});

test('two concurrent children have independent single-use observer state', async () => {
  const replies = await Promise.all([ask('revoked'), ask('plain')]);
  assert.deepEqual(replies, [success(expected('authority_changed',4)), success(plain)]);
});
