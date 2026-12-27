// Trusted test driver. Only this process holds the PostgreSQL client.
// The origin owns its key. Sibling processes inherit neither object.
import assert from 'node:assert/strict';
import test from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {fork,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {randomBytes,X509Certificate} from 'node:crypto';
import {existsSync,readdirSync,readFileSync,readlinkSync,writeFileSync} from 'node:fs';
import {createConnection,createServer} from 'node:net';
import {join} from 'node:path';
import {admin,invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import {prepareAnalyzer} from '../gateway/analyzer.mjs';
import {compileFirewall} from '../gateway/firewall.mjs';
import {confirmationModes} from './confirmation-connection.mjs';
import {runRedirect,redirectModes} from './redirect-probe.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';

const loopback='127.0.0.1';
const env={LANG:'C',TZ:'UTC'};
const until=ms=>({signal:AbortSignal.timeout(ms)});
const lockedArgs=['--jitless','--single-threaded','--min-semi-space-size=16','--max-semi-space-size=16'];

function ensureOffline() {
  const links=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2);
  assert.ok(links.length===1 && links[0].trim().startsWith('lo:'),'loopback-only network required');
  assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
  const status=readFileSync('/proc/self/status','utf8');
  assert.ok(process.getuid()>0 && /^NoNewPrivs:\s+1$/m.test(status));
  for (const key of ['CapEff','CapPrm','CapBnd','CapAmb','CapInh']) {
    assert.ok(new RegExp('^'+key+':\\s+0+$','m').test(status),'unexpected Linux capability');
  }
}

function compileGuard(directory) {
  const build=spawnSync('/usr/bin/cc',[
    '-std=c11','-O2','-Wall','-Wextra','-Werror','-fPIE','-pie',
    '-Wl,-z,now,-z,relro,-z,noexecstack','-DNODE_BINARY="'+process.execPath+'"',
    '-DOPENER_FILE="'+join(import.meta.dirname,'open-once.mjs')+'"',
    join(import.meta.dirname,'opener-guard.c'),'-o','opener-guard',
  ],{cwd:directory,env:{LANG:'C',PATH:'/usr/bin:/bin',TMPDIR:directory},
    stdio:'ignore',timeout:15000,killSignal:'SIGKILL'});
  assert.ok(!build.error && build.status===0,'opener guard compile failed');
}

function start(name,directory,children) {
  const child=fork(join(import.meta.dirname,name),[],{
    cwd:directory,env,execArgv:name==='broker.mjs'?lockedArgs:[],
    stdio:['ignore','ignore','ignore','ipc'],timeout:name==='origin-child.mjs'?65_000:25_000,killSignal:'SIGKILL',
  });
  const closed=once(child,'close');
  children.set(child,closed);
  return {child,closed};
}

async function canary() {
  let accepted=0;
  const server=createServer(socket=>{
    accepted++;
    socket.on('error',()=>socket.destroy());
    socket.end();
  });
  server.listen(0,loopback);
  await once(server,'listening',until(2000));
  const port=server.address().port;
  return {port,get hits(){return accepted;},
    async check(){
      const socket=createConnection({host:loopback,family:4,port});
      try {socket.resume();await once(socket,'end',until(2000));}
      finally {socket.destroy();}
    },
    close:()=>new Promise(resolve=>server.close(resolve)),
  };
}

async function control(db,sites,file,value) {
  const before=db.accepted();
  const client=await db.connect();
  try {
    assert.equal((await client.query('SELECT 1 AS ok')).rows[0].ok,1);
    assert.equal(db.accepted(),before+1);
  } finally {await client.end();}
  for (const site of sites) {
    const n=site.hits;
    await site.check();
    assert.equal(site.hits,n+1);
  }
  assert.ok(readFileSync(file).equals(value));
}

// Only inspect our own disposable test processes. Do not retain descriptors,
// paths or inode numbers. A missing procfs is a test failure, never a pass.
function checkInheritance(child) {
  function sockets(id) {
    const dir=join('/proc',String(id),'fd');
    const entries=[];
    for (const fd of readdirSync(dir)) {
      let link;
      try {link=readlinkSync(join(dir,fd));}
      catch(e) {if (id==='self' && e.code==='ENOENT') continue; throw e;}
      if (link.startsWith('socket:')) entries.push({fd,link});
    }
    return entries;
  }
  const parent=sockets('self'), broker=sockets(child.pid);
  assert.ok(parent.length>=5); // Includes existing DB clients and both canaries.
  assert.ok(broker.length===1 && broker[0].fd==='3','unexpected inherited socket');
  const shared=broker.filter(b=>parent.some(x=>x.link===b.link)).length;
  assert.equal(shared,0,'shared socket with issuer');
  return shared;
}

async function originCount(child,finish=false) {
  const wait=once(child,'message',until(3000));
  child.send(finish?'finish':'snapshot');
  const [counts,extra]=await wait;
  assert.ok(!extra);
  return counts;
}

// No user-selected IDs, target, SQL, method parameters or handles on IPC.
// Use the original private reservation on the driver's existing connection.
async function issue(db,args,setup,children,mode,leg) {
  const {child,closed}=start('broker.mjs',setup.directory,children);
  const [ready,handle]=await once(child,'message',until(7000));
  assert.ok(!handle && ready==='waiting');
  const inheritedClientSockets=checkInheritance(child);
  const actions=[];
  let atDial, armed=false;
  let busy=false, result, failed=false, reservation, reads=0;
  const reject=()=>{failed=true;child.kill('SIGKILL');};
  child.on('message',async (message,handle)=>{
    if (handle) {handle.destroy?.();return reject();}
    if (busy || failed || result) return reject();
    if (actions.length===0) {
      if (message!=='both-protected') return reject();
      actions.push(message);
      return;
    }
    if (message && typeof message==='object' && Object.hasOwn(message,'localPort')) {
      if (!leg?.arm || armed || reads!==2 || !atDial || Object.keys(message).length!==1) return reject();
      busy=true;
      try {
        await leg.arm(message,atDial);
        armed=true;
        child.send('armed',err=>{if(err) reject();});
      } catch {reject();}
      finally {busy=false;}
      return;
    }
    if (message!=='take' && message!=='read') {
      if (!message || typeof message!=='object') return reject();
      result=message;
      return;
    }
    busy=true;
    try {
      let lease;
      if (message==='take' && actions.length===1) {
        lease=leg ? await leg.transport.take(leg.signal) : await invoke(db,'observation_take',args);
        reservation=leg?.witness ? lease?.plan?.reservationId : lease?.reservationId;
      } else if (message==='read' && reservation && ++reads<=4) {
        if (mode==='revoked' && reads===2) {
          const change=await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
          assert.equal(change.rowCount,1);
        }
        lease=leg ? await leg.transport.read(reservation,leg.signal)
          : await invoke(db,'observation_read',[...args,reservation]);
        if (leg?.arm && reads===2) atDial=lease;
      } else return reject();
      actions.push(message);
      if (!child.connected) return reject();
      child.send(lease,err=>{if(err) reject();});
    } catch {reject();}
    finally {busy=false;}
  });
  const {directory,...input}=setup;
  if (leg) Object.assign(input,{watch:Boolean(leg.arm),witness:leg.witness});
  child.send(input);
  const ended=await closed;
  assert.deepEqual(ended,[0,null],'broker exit '+(ended[0]??'signal')+' after '+actions.join(','));
  assert.ok(!failed && !busy);
  const [reason,count]={
    direct:['manual_review_required',4], replay:['reservation_required',0],
    revoked:['authority_changed',2], offer:['redirect_checks_required',3],
    late:['authority_changed',2], landing:['manual_review_required',4],
  }[mode];
  assert.deepEqual(actions,['both-protected','take',...Array(count).fill('read')]);
  assert.equal(armed,Boolean(leg?.arm));
  const spent=['direct','offer','landing'].includes(mode);
  const expected={spent,reply:{reason,redirectCount:leg?1:0,canNavigate:false,publishable:false}};
  assert.ok(isDeepStrictEqual(result,expected),'incorrect or overbroad broker result');
  return leg ? result.reply : {reads,reason,inheritedClientSockets};
}

async function scenario(revoked,redirect,confirmation) {
  const build=prepareAnalyzer();
  const children=new Map(), sites=[];
  let db;
  try {
    const directory=build.directory;
    compileFirewall(directory);
    compileFirewall(directory,{broker:true});
    compileGuard(directory);
    const file=join(directory,'private-control'), value=randomBytes(32);
    writeFileSync(file,value,{mode:0o600,flag:'wx'});
    ensureOffline();
    db=await observationDatabase({countConnections:true,privateSocket:true});
    assert.ok(db.socketPath && !Object.hasOwn(db,'port'));
    const args=await approvedObservation(db,fixture.first);
    const [,,reviewId,reviewVersion,draftRevision,checkId]=args;
    const binding={reviewId,reviewVersion,draftRevision,checkId};
    for (let i=0;i<2;i++) sites.push(await canary());
    const {child,closed}=start('origin-child.mjs',directory,children);
    const ready=once(child,'message',until(10_000));
    const [site,handle]=await ready;
    assert.ok(!handle && Object.keys(site).sort().join(',')==='cert,port');
    assert.ok(site.cert===new X509Certificate(site.cert).toString());
    assert.equal(new X509Certificate(site.cert).checkHost('shop.example.com'),'shop.example.com');
    const setup={directory,...site,binding,probes:[db.socketPath,...sites.map(s=>s.port)]};

    const positive=()=>control(db,sites,file,value);
    if (redirect) {
      const probe=await runRedirect({
        db,args,setup,child,mode:redirect,positive,sites,confirmation,
        startLeg:(mode,leg)=>issue(db,args,setup,children,mode,leg),
        snapshot:()=>originCount(child),
      });
      const totals=await originCount(child,true);
      assert.deepEqual(await closed,[0,null]);
      assert.deepEqual(totals,probe.origin);
      ensureOffline();
      return probe;
    }
    await positive();
    const baseline=db.accepted();
    const counts=()=>[db.accepted()-baseline,...sites.map(s=>s.hits-1)];
    const modes=revoked?['revoked']:['direct','replay'];
    const n=revoked?0:1;
    const results=[];
    for (const mode of modes) {
      const result=await issue(db,args,setup,children,mode);
      const measured=await originCount(child);
      assert.deepEqual(measured,{tcp:n,http:n,valid:n});
      results.push({...result,httpAfter:measured.http});
      assert.deepEqual(counts(),[0,0,0]);
    }
    const totals=await originCount(child,true);
    assert.deepEqual(await closed,[0,null]);
    assert.deepEqual(totals,{tcp:n,http:n,valid:n});
    const charges=await db.query('SELECT count(*)::int AS n FROM advertising_observation_private.usage_events');
    assert.equal(charges.rows[0].n,1);
    const forbidden=counts();
    assert.deepEqual(forbidden,[0,0,0]);
    await control(db,sites,file,value);
    assert.deepEqual(counts(),[1,1,1]);
    const [postgres,controlA,controlB]=forbidden;
    ensureOffline();
    return {modes,results,origin:totals,forbidden:{postgres,controlA,controlB},controlsBeforeAndAfter:true,
      database:'unix-only-0700',network:'loopback-only',opener:'landlock-tcp+seccomp',
      deniedPerJob:{broker:3,opener:3},
      reservations:charges.rows[0].n,canNavigate:false,publishable:false};
  } finally {
    for (const [child] of children) if (child.exitCode===null && child.signalCode===null) child.kill('SIGKILL');
    await Promise.allSettled([...children.values()]);
    await Promise.all(sites.map(s=>s.close()));
    try {
      await db?.close();
      if (db) assert.ok(!existsSync(db.socketPath),'private socket not removed');
    } finally {build.remove();}
  }
}
for (const revoked of [false,true]) {
  test(revoked?'revoked before dial leaves every receiver untouched':
    'isolated broker and replay together cause exactly one authorized GET', {timeout:55_000},async()=>{
    const result=await scenario(revoked);
    console.log('Split results',JSON.stringify(result));
  });
}

for (const mode of redirectModes) {
  test('private socket, protected 302 redirect: '+mode,{timeout:90_000},async()=>{
    const result=await scenario(false,mode);
    console.log('Redirect results',JSON.stringify(result));
  });
}

for (const mode of confirmationModes) {
  test('private socket, manual confirmation: '+mode,{timeout:90_000},async()=>{
    const result=await scenario(false,'initial',mode);
    assert.equal(result.confirmation.mode,mode);
    console.log('Confirmation results',JSON.stringify(result));
  });
}

for (const missing of ['broker filter','opener guard']) {
  test('missing '+missing+' prevents readiness and all grant requests', {timeout:15_000},async()=>{
    const build=prepareAnalyzer();
    try {
      compileFirewall(build.directory);
      if (missing==='opener guard') compileFirewall(build.directory,{broker:true});
      const {child,closed}=start('broker.mjs',build.directory,new Map());
      let messages=0;
      child.on('message',()=>{messages++;child.kill('SIGKILL');});
      assert.deepEqual(await closed,[missing==='broker filter'?70:86,null]);
      assert.equal(messages,0);
    } finally {build.remove();}
  });
}
