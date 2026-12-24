'use strict';
// Real HTTPS on loopback only. No public host, provider, account or stored key.
const test = require('node:test');
const assert = require('node:assert/strict');
const https = require('node:https');
const dns = require('node:dns');
const http = require('node:http');
const {getEventListeners, once} = require('node:events');
const {execFileSync} = require('node:child_process');
const {mkdtempSync, writeFileSync, readFileSync, rmSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const folder = 'src/server/advertising-destination/';
const {MAX_LANDING_BYTES} = loader()(folder + 'landing.ts');
const pin = Object.freeze({address:'127.0.0.1', family:4});
const origin = 'https://shop.example.com';
const html = '<html><body>Üks</body></html>';
const mime = 'text/html; charset=UTF-8';
const rejected = {kind:'rejected'};
const manual = {kind:'page', assessment:'manual_review_required'};

function ephemeralCertificate() {
  const dir = mkdtempSync(join(tmpdir(), 'selqiro-local-tls-'));
  try {
    writeFileSync(join(dir, 'local.cnf'), [
      '[req]', 'distinguished_name=subject', 'x509_extensions=ext', 'prompt=no',
      '[subject]', 'CN=shop.example.com', '[ext]', 'subjectAltName=DNS:shop.example.com',
      'basicConstraints=critical,CA:FALSE', 'extendedKeyUsage=serverAuth', '',
    ].join('\n'), {mode:0o600});
    execFileSync('/usr/bin/openssl', ['req','-new','-x509','-nodes','-days','1','-sha256',
      '-newkey','rsa:2048','-config','local.cnf','-keyout','key.pem','-out','cert.pem'],
      {cwd:dir, env:{HOME:dir, PATH:'/usr/bin:/bin'}, stdio:'ignore', timeout:15000});
    return {key:readFileSync(join(dir,'key.pem')), cert:readFileSync(join(dir,'cert.pem'))};
  } finally {rmSync(dir, {recursive:true, force:true});}
}
let identity;
test.before(() => {identity = ephemeralCertificate();});
test.after(() => {identity?.key.fill(0);});

async function fixture(t) {
  const received = [], errors = [], violations = [];
  let respond, trusted;
  const server = https.createServer(identity, (request, response) => {
    received.push({method:request.method, url:request.url, headers:request.headers, sni:request.socket.servername});
    respond(response);
  });
  server.listen(0, pin.address);
  await once(server,'listening');
  const port = server.address().port;
  t.after(async () => {
    const closed = once(server,'close');
    server.close();
    server.closeAllConnections();
    await closed;
    // The adapter converts synchronous request errors into a rejection. Assert
    // these independently so unexpected I/O cannot masquerade as a good test.
    assert.deepEqual(violations, []);
  });
  const forbidden = () => {violations.push('unexpected network or DNS'); throw Error('offline test');};
  for (const [object, method] of [[http,'get'],[http,'request'],[https,'get'],[globalThis,'fetch'],
    [dns,'lookup'],[dns.promises,'lookup']]) t.mock.method(object,method,forbidden);
  const request = https.request;
  const send = t.mock.method(https, 'request', options => {
    try {
      assert.equal(options.hostname, pin.address);
      assert.equal(options.family, 4);
      assert.equal(options.port, 443);
      assert.equal(options.agent, false);
      assert.equal(options.rejectUnauthorized, true);
      assert.equal(options.insecureHTTPParser, false);
      assert.equal(options.socketPath, undefined);
      assert.equal(options.minVersion, 'TLSv1.2');
    } catch (error) {violations.push(error.message); throw error;}
    const req = request({...options, port, ca:trusted ? identity.cert : [], lookup:forbidden});
    req.on('error', error => errors.push(error.code));
    return req;
  });
  const load = loader({[folder + 'network.ts']:{
    selectPublicAddress: records => records.length === 1 && records[0] === pin ? pin : null,
    resolvePublicAddress: async host => host === 'shop.example.com' ? pin : null,
  }});
  const {exchangePinnedPage} = load(folder + 'exchange.ts');
  const observe = async (lease, responses) => {
    const {inspectReservedDestination} = load(folder + 'observe.ts');
    trusted = true;
    respond = res => {
      const handle = responses.shift();
      if (!handle) {violations.push('extra request'); return res.destroy();}
      handle(res);
    };
    return inspectReservedDestination({take:async()=>lease, read:async()=>structuredClone(lease)});
  };
  const run = async (respondWith, {target = origin, signal = new AbortController().signal, trust = true} = {}) => {
    respond = respondWith;
    trusted = trust;
    const before = send.mock.callCount();
    const result = await exchangePinnedPage(target, pin, signal);
    assert.ok(send.mock.callCount() - before <= 1, 'one hop cannot retry or follow a redirect');
    assert.equal(getEventListeners(signal,'abort').length, 0);
    return result;
  };
  return {run,observe,received,errors,attempts:() => send.mock.callCount()};
}
const reply = (content = html) => res => {
  res.writeHead(200, {'Content-Type':mime,'Content-Length':Buffer.byteLength(content)});
  res.end(content);
};
const raw = (headers, body = '', status = '200 OK') => res => {
  res.socket.end(['HTTP/1.1 ' + status,'Connection: close',...headers,'',body].join('\r\n'));
};

test('a pinned connection retains TLS SNI and the intended HTTP host without ambient headers or fragments', async t => {
  const f = await fixture(t);
  assert.deepEqual(await f.run(reply(), {target:origin + '/õli?id=5#info'}), manual);
  assert.deepEqual(f.received, [{method:'GET',url:'/%C3%B5li?id=5',sni:'shop.example.com',headers:{
    host:'shop.example.com',accept:'text/html','accept-encoding':'identity',
    'user-agent':'Selqiro-Advertisement-Review/1.0',connection:'close',
  }}]);
});

test('wrong host and untrusted certificates both stop the request before HTTP', async t => {
  const f = await fixture(t);
  assert.deepEqual(await f.run(reply(), {target:'https://other.example.com/'}), rejected);
  assert.deepEqual(await f.run(reply(), {trust:false}), rejected);
  assert.equal(f.attempts(), 2);
  assert.equal(f.received.length, 0);
  assert.ok(f.errors.includes('ERR_TLS_CERT_ALTNAME_INVALID'));
  assert.ok(f.errors.some(code => /SELF_SIGNED|CERTIFICATE|ISSUER_CERT/.test(code)));
});

test('no socket for rejected targets or cancellation before dispatch', async t => {
  const f = await fixture(t);
  for (const target of ['http://shop.example.com','https://user@shop.example.com/',origin + '/?token=hidden',
    origin + '//other.example.com',origin + '/' + 'õ'.repeat(1800)])
    assert.deepEqual(await f.run(reply(), {target}), rejected);
  assert.deepEqual(await f.run(reply(), {signal:AbortSignal.abort()}), rejected);
  assert.equal(f.attempts(), 0);
});

test('one redirect is reported, never followed and no cookie survives to a separate exchange', async t => {
  const f = await fixture(t);
  const headers = ['Location: /next','Set-Cookie: marker=synthetic; Secure','Content-Length: 0'];
  assert.deepEqual(await f.run(raw(headers,'','302 Found')), {kind:'redirect',status:302,location:'/next'});
  assert.equal(f.received.length, 1);
  assert.deepEqual(await f.run(reply()), manual);
  assert.equal(f.received.length, 2);
  assert.equal(f.received[1].headers.cookie, undefined);
  for (const fields of [[],['Location: /a','locATion: /b'],['Location: /a b'],['Location: /a','Refresh: 1']])
    assert.deepEqual(await f.run(raw(fields,'','302 Found')),rejected);
});

test('malformed, duplicate, excessive or unsafe HTTP headers are rejected', async t => {
  const f = await fixture(t);
  const type = 'Content-Type: ' + mime, length = 'Content-Length: ' + Buffer.byteLength(html);
  const cases = [[length],[type],[type,type,length],[type,length,length],[type,length,'in valid'],
    ['Content-Type: image/png',length],['Content-Type: text/html',length],['Content-Type: text/html; charset=latin1',length],
    [type,length,'Refresh: 0'],[type,length,'Location: /a'],[type,length,'Content-Disposition: attachment'],
    [type,length,'Content-Encoding: gzip'],[type,length,'Transfer-Encoding: chunked'],
    [type,length,'X-Large: ' + 'x'.repeat(16384)], [type,length,...Array(81).fill('X-Test: value')]];
  for (const headers of cases) assert.deepEqual(await f.run(raw(headers,html)),rejected);
  assert.equal(f.received.length,cases.length);
});

test('declared length, chunked bytes, trailers, truncation and UTF-8 are checked independently', async t => {
  const f = await fixture(t);
  const exact = '<html>' + 'x'.repeat(MAX_LANDING_BYTES - 13) + '</html>';
  const type = 'Content-Type: ' + mime;
  assert.deepEqual(await f.run(reply(exact)),manual);
  assert.deepEqual(await f.run(reply(exact+'!')),rejected);
  assert.deepEqual(await f.run(raw([type,'Content-Length: 100'],html)),rejected);
  const chunks = extra => res => {
    res.writeHead(200,{'Content-Type':mime,'Transfer-Encoding':'chunked'});
    res.write(exact.slice(0,1024));
    res.end(exact.slice(1024)+extra);
  };
  assert.deepEqual(await f.run(chunks('')),manual);
  assert.deepEqual(await f.run(chunks('!')),rejected);
  const chunk = Buffer.byteLength(html).toString(16) + '\r\n' + html + '\r\n';
  for (const tail of ['','0\r\nLocation: /late\r\n\r\n','ZZ\r\n'])
    assert.deepEqual(await f.run(raw([type,'Transfer-Encoding: chunked'],chunk+tail)),rejected);
  const invalid = Buffer.concat([Buffer.from('<html>'),Buffer.from([0xff]),Buffer.from('</html>')]);
  assert.deepEqual(await f.run(reply(invalid)),{kind:'page',assessment:'invalid_html'});
});

test('cancellation while waiting for the end of a response clears its listener and returns no bytes', async t => {
  const f = await fixture(t);
  const controller = new AbortController();
  const outcome = await f.run(res => {
    res.writeHead(200,{'Content-Type':mime,'Transfer-Encoding':'chunked'});
    res.write('<html>');
    setImmediate(() => controller.abort());
  }, {signal:controller.signal});
  assert.equal(f.received.length,1);
  assert.equal(controller.signal.aborted,true);
  assert.deepEqual(outcome,rejected);
});

test('loopback HTTPS with the full worker stops before an unchecked hop, then recognizes a meta refresh', async t => {
  const {lease,next} = require('./lease-fixture.cjs');
  const f = await fixture(t);
  const redirect = raw(['Location: /final','Content-Length: 0','Set-Cookie: marker=test; Secure'],'','302 Found');
  const first = await f.observe(lease(),[redirect]);
  assert.deepEqual(first,{reason:'redirect_checks_required',redirectCount:1,canNavigate:false,publishable:false});
  assert.equal(f.attempts(),1);
  const second = await f.observe(lease([next]),[redirect,
    reply('<html><head><meta http-equiv="refresh" content="0;url=/more"></head></html>')]);
  assert.deepEqual(second,{reason:'html_redirect',redirectCount:1,canNavigate:false,publishable:false});
  assert.deepEqual(f.received.map(r=>r.url),['/offer','/offer','/final']);
  assert.equal(f.received[2].headers.cookie,undefined);
  assert.equal(f.received[2].headers.referer,undefined);
  assert.equal(f.attempts(),3);
});

test('the wire target retains an empty query and omits only the browser fragment', async t => {
  const f = await fixture(t);
  assert.deepEqual(await f.run(reply(),{target:origin+'/offer?#note'}),manual);
  assert.equal(f.received[0].url,'/offer?');
});
