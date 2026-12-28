'use strict';
// Four separate UIDs. Single-use test protocol with no action or target input.
const fs=require('node:fs');
const {once}=require('node:events');
const role=process.getuid();
let link;
// The analyzer cannot run Node's regular shutdown after lockdown.
const fail=()=>role===12004 && link?link.reject():process.exit(78);
process.once('uncaughtException',fail);
process.once('unhandledRejection',fail);
if(process.getgid()!==role || process.cwd()!=='/roles/'+role ||
   Object.keys(process.env).sort().join(',')!=='LANG,TZ' ||
   process.env.LANG!=='C' || process.env.TZ!=='UTC') fail();

function send(fd,s) {
  const b=Buffer.from(s);
  if(fs.writeSync(fd,b)!==b.length) fail();
}
function read(fd,size) {
  const b=Buffer.alloc(size);
  let i=0;
  while(i<size) {
    const n=fs.readSync(fd,b,i,size-i);
    if(!n) fail();
    i+=n;
  }
  return b;
}
function expect(fd,s) { if(!read(fd,s.length).equals(Buffer.from(s))) fail(); }
function audit() { if(link.verify()!==1) fail(); }
function peer(fd,tag) { send(fd,tag); expect(fd,tag); }

if(role!==12002) link=require('./link.node');
const ipc=async (tag,accept=false)=>{
  const [msg,handle]=await once(process,'message');
  if(msg!==tag || Boolean(handle)!==accept) fail();
  return handle;
};
const signal=msg=>new Promise((resolve,reject)=>{
  process.send(msg,e=>e?reject(e):resolve());
});
async function opener() {
  if(!process.connected || process.channel.fd!==3 || !process.permission ||
    process.permission.has('child') || process.permission.has('fs.write') ||
    process.permission.has('fs.read','/') || process.argv[2]!=='18443') fail();
  const {createConnection}=require('node:net');
  async function denied(options,code) {
    let sock;
    try {
      sock=createConnection(options);
      await once(sock,'connect',{signal:AbortSignal.timeout(1200)});
      fail();
    } catch(e) { if(e.code!==code) fail(); }
    finally { sock?.destroy(); }
  }
  async function probe() {
    for(const file of ['/tmp/key-owner/test.pem','/tmp/db-owner/data','/tmp/db-owner/data/PG_VERSION']) {
      try { fs.openSync(file,'r'); fail(); }
      catch(e) { if(e.code!=='ERR_ACCESS_DENIED') fail(); }
    }
    await denied({path:'/tmp/db-owner/.s.PGSQL.5432'},'EPERM');
    await denied({host:'127.0.0.1',family:4,port:5432},'EACCES');
  }
  await probe();
  const start=ipc('open');
  await signal('locked');
  await start;
  const socket=createConnection({host:'127.0.0.1',family:4,port:18443});
  await once(socket,'connect',{signal:AbortSignal.timeout(2000)});
  if(socket.remoteAddress!=='127.0.0.1' || socket.remotePort!==18443) fail();
  const middle=ipc('mid');
  await new Promise((ok,no)=>process.send('socket',socket,{keepOpen:false},err=>err?no(err):ok()));
  await middle;
  if(socket._handle) fail();
  await probe();
  const end=ipc('end');
  await signal('checked');
  await end;
  await probe();
  send(1,'OPENER_PASS checks=3 opened=1 transferred=1\n');
  await signal('finished');
}

async function broker() {
  if(!process.connected || process.channel.fd!==3 || process.pid<2) fail();
  // Node consults stdio during Socket._destroy. Prepare both inherited
  // output streams now, before installing the immutable file filter.
  void process.stderr;
  void process.stdout;
  const install=require('./guard.node');
  // fd 3 is the opener channel, fd 4 is the gateway. No child is spawned.
  // Reserve fd 5 only as an unused filter slot, never for a recipient.
  if(install(process.pid,4,5)!==true) fail();
  audit();
  await ipc('locked');
  expect(4,'R');
  send(1,'ALL_LOCKED roles=4\n');
  expect(0,'G');
  const received=ipc('socket',true);
  await signal('open');
  const socket=await received;
  if(!socket._handle || socket.destroyed || socket.remoteAddress!=='127.0.0.1' || socket.remotePort!==18443) fail();
  socket.pause();
  const closed=once(socket,'close');
  if(link.transfer(socket._handle.fd)!==1) fail();
  socket.destroy();
  await closed;
  if(!socket.destroyed || socket._handle) fail();
  send(4,'D');
  expect(0,'M');
  audit();
  const ok=ipc('checked');
  await signal('mid');
  await ok;
  peer(4,'M');
  send(1,'IN_FLIGHT roles=4 checked=4\n');
  expect(4,'V');
  send(1,'OBSERVED manual_review_required\n');
  expect(0,'F');
  audit();
  const end=ipc('finished');
  await signal('end');
  await end;
  peer(4,'F');
  send(1,'BROKER_PASS checks=3 grants=1 forwarded=1\n');
}

async function gateway() {
  // TLS socket teardown also consults inherited stdio. Initialize the
  // streams while trusted setup is still allowed, before accepting any fd.
  void process.stderr;
  void process.stdout;
  const path='/tmp/fixture-ca.pem';
  const st=fs.lstatSync(path);
  if(!st.isFile() || st.uid!==12010 || (st.mode&0o777)!==0o444) fail();
  const fetchOnce=require('./transport.cjs')(fs.readFileSync(path));
  const install=require('./guard.node');
  if(install(0)!==true) fail();
  audit();
  expect(4,'R');
  send(3,'R');
  const fd=link.transfer();
  expect(3,'D');
  const body=await fetchOnce(fd,()=>{
    expect(3,'M');
    audit();
    peer(4,'M');
    send(3,'M');
  });
  if(body.length!==59) fail();
  send(4,body);
  body.fill(0);
  expect(4,'manual_review_required\n');
  send(3,'V');
  expect(3,'F');
  audit();
  peer(4,'F');
  send(1,'GATEWAY_PASS checks=3 received=1 tls=verified requests=1 pages=1\n');
  send(3,'F');
}

function analyzer() {
  if(!process.permission || process.permission.has('child') || process.permission.has('worker') ||
     process.permission.has('fs.read','/') || process.permission.has('fs.write')) fail();
  const {assessLandingPage}=require('./landing.cjs');
  const finish=require('./guard.node');
  if(typeof finish!=='function') fail();
  audit();
  send(1,'R');
  expect(0,'M');
  audit();
  send(1,'M');
  const page=read(0,59);
  const result=assessLandingPage(page);
  page.fill(0);
  if(result!=='manual_review_required') fail();
  send(1,result+'\n');
  expect(0,'F');
  audit();
  send(1,'F');
  finish();
}
if(role===12004) analyzer();
else {
  const run=({12001:broker,12002:opener,12003:gateway})[role];
  if(!run) fail();
  run().then(()=>process.exit(0),fail);
}
