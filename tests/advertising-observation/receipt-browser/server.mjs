import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {admin} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {observe,elapse,policyVersion,verify} from '../gateway/redirectRecoveryFixture.mjs';
import {resumeRedirectBudget} from '../gateway/redirectBudget.mjs';

// End a real HTTP response early. A partial response distinguishes a lost
// acknowledgement from a connection failure before the request was sent.
function interrupt(response) {
  response.writeHead(200,{'Content-Type':'application/json','Content-Length':128,'Connection':'close'});
  response.write('{',() => response.destroy());
}

export async function testServer(t,assets,{late,language,reload}) {
  const {db,gateway,command,warningUntil} = await observe(t,late,{saveWarning:true});
  await elapse(db);
  const old = await db.query(
    'UPDATE advertising_observation_private.destination_hold SET warning_until=1 WHERE warning_until=$1',
    [warningUntil]);
  assert.equal(old.rowCount,1);
  const state = {requests:[],loads:0,lookups:0,commits:0,cutReplies:0,receipts:0};
  const provider = {async check(request) {
    state.lookups++;
    assert.equal(request.destinationUrl,fixture.next);
    return {...request,policyVersion,result:fixture.clear(Date.now())};
  }};
  let origin,sessionKey,submitted,committed,problem;
  async function handle() {
    // Reconstruct from the database, including on reload after the hold
    // has disappeared. Never supply an operation ID from the test server.
    const issuer = await resumeRedirectBudget(db);
    const cases = await issuer.recoveryCases(async () => admin,provider);
    assert.equal(cases.length,1);
    const [bound] = cases;
    assert.match(bound.caseKey,/^[a-f0-9]{64}$/);
    sessionKey ??= bound.caseKey;
    assert.ok(sessionKey===bound.caseKey);
    return bound;
  }
  async function audit() {
    const {rows} = await db.query(`
      SELECT c.xmin::text AS revision,c.confirmed_at::text AS stamp,
        c.operation_key=sha256(uuid_send($1::uuid)) AS exact,
        c.scope_key=$2 AS scoped,
        (SELECT count(*)::int FROM advertising_observation_private.destination_hold) AS holds,
        (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS checks
      FROM advertising_observation_private.confirmation_receipt c
    `,[submitted,sessionKey]);
    assert.equal(rows.length,1);
    const [row] = rows;
    assert.ok(row.exact && row.scoped);
    assert.equal(row.holds,0);
    assert.equal(row.checks,0);
    await verify(db,gateway,command,3,false);
    return row;
  }

  async function serve(req,res) {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src data:");
    assert.equal('http://'+req.headers.host,origin);
    if (req.method==='GET') {
      if (req.url==='/favicon.ico') {res.writeHead(204);return res.end();}
      if (req.url==='/app.js') {
        res.setHeader('Content-Type','text/javascript; charset=utf-8');
        return res.end(assets.script);
      }
      assert.equal(req.url,'/');
      state.loads++;
      await handle();
      res.setHeader('Content-Type','text/html; charset=utf-8');
      return res.end(`<!doctype html><html lang="${language}"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>Selqiro · ${language==='et'?'Katsevaade':'Test view'}</title>
        <style>body{margin:0;padding:12px;background:#f6f7f6;font:16px Arial;color:#192a26}
        main{max-width:760px;margin:12px auto}button{font:inherit}${assets.css}</style>
        <main data-scope="${sessionKey}"></main><script src="/app.js"></script></html>`);
    }
    assert.equal(req.method,'POST');
    assert.equal(req.headers.origin,origin);
    assert.equal(req.headers['content-type'],'application/json');
    const kind = req.url.slice(1);
    assert.ok(['read','recheck','confirm','receipt'].includes(kind));
    state.requests.push(kind);
    let raw = '';
    for await (const chunk of req) {
      raw+=chunk;
      assert.ok(raw.length<=2048);
    }
    const input = JSON.parse(raw);
    const current = await handle();
    const signal = new AbortController().signal;
    let reply;
    if (kind==='read') {
      assert.deepEqual(input,{});
      reply = await current.read(signal);
      assert.equal(reply.value.record.status.blocked,true);
      assert.equal(reply.value.record.status.canNavigate,false);
      assert.equal(reply.value.record.status.publishable,false);
    } else if (kind==='receipt') {
      assert.ok(committed && Object.keys(input).length===1 && input.operationId===submitted);
      reply = await current.check(input,signal);
      state.receipts++;
      assert.ok(reply.operationId===submitted && reply.value.operationId===submitted);
      assert.equal(reply.value.outcome,'removed');
      assert.equal(String(reply.value.confirmedAt),committed.stamp);
      assert.deepEqual(await audit(),committed);
      if (reload && state.receipts===1) {
        state.cutReplies++;
        return interrupt(res);
      }
    } else {
      assert.equal(input.action.kind,kind);
      if (kind==='recheck') {
        assert.equal(input.operationId,undefined);
        reply = await current.run(input.action,signal);
        assert.equal(reply.value,true);
        await verify(db,gateway,command,3,true);
      } else {
        assert.ok(!submitted && input.operationId);
        submitted = input.operationId;
        reply = await current.run(input.action,signal,submitted);
        assert.ok(reply.value===true && reply.operationId===submitted);
        // The confirmation transaction is over. A separate PostgreSQL session
        // must see the exact receipt and absence of the hold BEFORE cutting TCP.
        committed = await audit();
        state.commits++;
        state.cutReplies++;
        return interrupt(res);
      }
    }
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.end(JSON.stringify(reply));
  }
  const server = createServer((req,res) => {
    serve(req,res).catch(error => {problem ??= error; res.destroy();});
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  origin = 'http://127.0.0.1:'+server.address().port;
  t.after(() => new Promise(resolve => {server.close(resolve);server.closeAllConnections();}));
  async function verifyStage(loads,receipts) {
    if (problem) throw problem;
    assert.deepEqual(state,{
      requests:['read','recheck','read','confirm',...Array(receipts).fill('receipt')],
      loads,lookups:1,commits:1,cutReplies:1+Number(reload && receipts>0),receipts,
    });
    assert.deepEqual(await audit(),committed);
    return {...structuredClone(state),dailyReservations:3,targetRequests:0,receiptUnchanged:true};
  }
  return {origin,verifyStage,failIfBroken(){if (problem) throw problem;}};
}
