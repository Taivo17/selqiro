import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {readFileSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {prepareAnalyzer, startAnalyzer} from './analyzer.mjs';

let build;
before(() => {build = prepareAnalyzer();});
after(() => build?.remove());

const ordinary = Buffer.from('<html><body>Üks</body></html>');
const exact = Buffer.from('<html>'+'a'.repeat(131072 - 13)+'</html>');
async function withAnalyzer(check) {
  const parent = new AbortController();
  const task = new AbortController();
  const child = await startAnalyzer(build.directory, parent.signal);
  assert.ok(child);
  try {await check(child, task, parent);}
  finally {await child.close();}
  for (const controller of [parent,task]) assert.equal(getEventListeners(controller.signal,'abort').length,0);
}

test('the isolated inspector receives exactly 128 KiB once, without mutating its caller', async () => {
  await withAnalyzer(async (child,task) => {
    const first = child.assess(exact,task.signal);
    assert.equal(await child.assess(ordinary,task.signal),null);
    assert.equal(await first,'manual_review_required');
    assert.equal(await child.assess(ordinary,task.signal),null);
    assert.equal(exact.subarray(-7).toString(),'</html>');
  });
});

test('static inspection flags an HTML redirect, many active tags and invalid UTF-8 bytes', async () => {
  for (const [body,expected] of [
    [Buffer.from('<html><meta http-equiv="refresh" content="0;url=/other"></html>'),'html_redirect'],
    [Buffer.from('<html>'+'<script>'.repeat(16382)+'</html>'),'active_content'],
    [new Uint8Array([0xff,0]),'invalid_html'],
  ]) await withAnalyzer(async (child,task) => {
    assert.equal(await child.assess(body,task.signal),expected);
  });
});

test('empty, oversized and non-binary data consume the analyzer without a second attempt', async () => {
  for (const data of [Buffer.alloc(0), Buffer.concat([exact,Buffer.from('x')]), 'not bytes']) {
    await withAnalyzer(async (child,task) => {
      assert.equal(await child.assess(data,task.signal),null);
      assert.equal(await child.assess(ordinary,task.signal),null);
    });
  }
});

test('cancellation before startup, after readiness or during assessment yields no signal', async () => {
  assert.equal(await startAnalyzer(build.directory,AbortSignal.abort()),null);
  await withAnalyzer(async (child,task,parent) => {
    parent.abort();
    assert.equal(await child.assess(ordinary,task.signal),null);
  });
  await withAnalyzer(async (child,task) => {
    const result = child.assess(exact,task.signal);
    task.abort();
    assert.equal(await result,null);
  });
});

test('the analyzer never reaches readiness without its native filter', async () => {
  const path = join(build.directory,'lockdown.node');
  renameSync(path,path+'.absent');
  try {assert.equal(await startAnalyzer(build.directory,new AbortController().signal),null);}
  finally {renameSync(path+'.absent',path);}
});

// Inject faults in the disposable test copy only, after real lockdown.
async function withFault(output,check) {
  const path = join(build.directory,'worker.cjs');
  const source = readFileSync(path,'utf8');
  const changed = source.replace("assessLandingPage(buffer.subarray(0, size))+'\\n'",output);
  assert.notEqual(changed,source);
  writeFileSync(path,changed);
  try {await withAnalyzer(check);} finally {writeFileSync(path,source);}
}

test('unknown, oversized, duplicate and incomplete worker replies yield no assessment', async () => {
  for (const value of ['unexpected\n', 'x'.repeat(128), 'invalid_html\ninvalid_html\n','active_content']) {
    await withFault(JSON.stringify(value), async (child,task) => {
      assert.equal(await child.assess(ordinary,task.signal),null);
    });
  }
});

test('a signal deadline terminates a blocked child and allows idempotent cleanup', async () => {
  await withFault('Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0)', async child => {
    const deadline = AbortSignal.timeout(100);
    assert.equal(await child.assess(ordinary,deadline),null);
    assert.equal(deadline.aborted,true);
    await child.close();
    assert.equal(getEventListeners(deadline,'abort').length,0);
  });
});
