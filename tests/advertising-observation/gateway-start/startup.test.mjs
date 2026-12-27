// The parent observes milestones only. Never copy a child's output, IPC
// payloads, arguments or environment into test logs. Keep the normal gate.
import assert from 'node:assert/strict';
import {channel} from 'node:diagnostics_channel';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {prepareAnalyzer,startAnalyzer} from '../gateway/analyzer.mjs';
import {openFixtureGateway} from '../gateway/gateway.mjs';
import {observe,verify} from '../gateway/redirectRecoveryFixture.mjs';

const worker = fileURLToPath(new URL('../gateway/process.mjs', import.meta.url));

function watch(t,name) {
  const events = channel('child_process');
  const reports = [];
  function track({process:child}) {
    child.once('spawn',() => {
      const gateway = child.spawnargs.includes(worker);
      if (!gateway && !child.spawnargs.some(s=>s.endsWith('/worker.cjs'))) return;
      const row = {kind:gateway?'gateway':'analyzer',locked:0,take:0,reads:0,reply:'none',exit:'pending'};
      reports.push(row);
      if (gateway) child.on('message',m => {
        if (m==='locked') row.locked++;
        else if (m==='take') row.take++;
        else if (m==='read') row.reads++;
        else {
          const reason=m?.reason;
          row.reply=['manual_review_required','redirect_checks_required','observation_failed',
            'authority_changed','reservation_required','response_rejected','interrupted'].includes(reason)
            ? reason : 'other';
        }
      });
      child.once('close',(code,signal) => {
        row.exit=signal ? (['SIGKILL','SIGABRT','SIGSEGV','SIGSYS'].includes(signal)?signal:'signal')
          : ([0,1,70,71,72].includes(code) ? code : 'other');
      });
    });
  }
  events.subscribe(track);
  t.after(() => {
    events.unsubscribe(track);
    console.log('Gateway stages',name,JSON.stringify(reports));
  });
  return reports;
}

test('standalone analyzer is locked, receives one fixed page and exits cleanly',async t=>{
  const reports=watch(t,'analyzer');
  const build=prepareAnalyzer();
  try {
    const signal=new AbortController().signal;
    const analyzer=await startAnalyzer(build.directory,signal);
    assert.ok(analyzer,'analyzer_not_ready');
    try {
      assert.equal(await analyzer.assess(Buffer.from('<html><body>Sample</body></html>'),signal),
        'manual_review_required');
    } finally {await analyzer.close();}
    assert.equal(reports.length,1);
    assert.equal(reports[0].exit,0);
  } finally {build.remove();}
});

for (const mode of ['sameOrigin','plain']) {
  test('isolated loopback gateway completes '+mode+' with one authorized socket',async t=>{
    const reports=watch(t,mode);
    const gateway=await openFixtureGateway();
    t.after(()=>gateway.close());
    gateway.serve(mode);
    const {id,lease}=fixture;
    const binding={reviewId:id(1),reviewVersion:id(2),draftRevision:id(3),checkId:id(4)};
    const plan=lease();
    const reply=await gateway.observe(binding,{take:async()=>plan,read:async()=>plan});
    const redirect=mode==='sameOrigin';
    const reason=redirect?'redirect_checks_required':'manual_review_required';
    console.log('Loopback counts',mode,gateway.connections,gateway.received.length);
    assert.deepEqual(reply,{reason,redirectCount:Number(redirect),publishable:false,canNavigate:false});
    assert.equal(gateway.connections,1);
    assert.deepEqual(gateway.received.map(x=>[x.method,x.url]),[['GET','/offer']]);
    assert.deepEqual(reports,[{kind:'gateway',locked:1,take:1,reads:redirect?3:4,reply:reason,exit:0}]);
  });
}

for (const late of [false,true]) {
  const label=late?'late':'initial';
  test('persistent '+label+' threat after local 302 with a disposable PostgreSQL instance',async t=>{
    const reports=watch(t,label);
    const {db,gateway,command}=await observe(t,late,{saveWarning:true});
    await verify(db,gateway,command,2,true);
    assert.equal(reports.length,late?2:1);
    for(const row of reports) {
      assert.equal(row.locked,1);
      assert.equal(row.take,1);
      assert.equal(row.exit,0);
    }
  });
}
