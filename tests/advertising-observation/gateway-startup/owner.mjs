// Two owners. Only fixed operations on disposable data in a new container.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createPrivateKey,createPublicKey,generateKeyPairSync,sign,verify} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const uid=process.getuid();
const op=process.argv[2];
const db='/tmp/db-owner';
const key='/tmp/key-owner';
const data=db+'/data';
const socket=db+'/.s.PGSQL.5432';
const pem=key+'/test.pem';
const bin='/opt/driver/node_modules/@embedded-postgres/linux-x64/native/bin/';
function file(name,mode,kind='isFile') {
  const stat=lstatSync(name);
  assert.ok(stat[kind]() && stat.uid===uid && (stat.mode&0o777)===mode);
  return stat;
}
function inaccessible(name) {
  assert.throws(()=>readFileSync(name),err=>err.code==='EACCES');
}
function ctl(name,...args) {
  const r=spawnSync(bin+name,args,{stdio:'ignore',timeout:30000,killSignal:'SIGKILL'});
  assert.ok(!r.error && r.status===0 && r.signal===null);
}
function arrivals() {
  const log=readFileSync(db+'/server.log','utf8');
  return (log.match(/^fixture-LOG:\s+connection received: host=/gm)||[]).length;
}
async function database() {
  assert.equal(uid,1000);
  if(op==='db-start') {
    mkdirSync(db,{mode:0o700});
    ctl('initdb','-D',data,'-U','fixture','-A','trust','--no-locale','--encoding=UTF8');
    ctl('pg_ctl','-D',data,'-l',db+'/server.log','-o',
        "-h '' -p 5432 -k "+db+" -c unix_socket_permissions=0700 -c log_connections=on -c log_line_prefix=fixture-",
        '-w','start');
    assert.equal(arrivals(),0);
    return;
  }
  file(db,0o700,'isDirectory');
  file(data,0o700,'isDirectory');
  file(socket,0o700,'isSocket');
  assert.equal(readFileSync(data+'/PG_VERSION','utf8').trim(),'17');
  if(op==='db-stop') {
    ctl('pg_ctl','-D',data,'-m','fast','-w','stop');
    assert.equal(arrivals(),8);
    assert.ok(!existsSync(socket) && !existsSync(data+'/postmaster.pid'));
    rmSync(db,{recursive:true});
    return;
  }
  assert.equal(op,'db-check');
  inaccessible(pem);
  const expected=Number(process.argv[3]);
  assert.ok(Number.isInteger(expected) && expected>=0 && arrivals()===expected);
  const {Client}=createRequire(import.meta.url)('/opt/driver/node_modules/pg');
  const client=new Client({host:db,port:5432,user:'fixture',database:'postgres',
    connectionTimeoutMillis:3000,query_timeout:3000});
  await client.connect();
  try {
    const {rows}=await client.query("SELECT current_setting('listen_addresses')='' AND "+
      "current_setting('unix_socket_directories')=$1 AND current_setting('data_directory')=$2 "+
      "AND inet_client_addr() IS NULL AND inet_server_addr() IS NULL AS ok",[db,data]);
    assert.deepEqual(rows,[{ok:true}]);
  } finally {await client.end();}
  assert.equal(arrivals(),expected+1);
}
function keyOwner() {
  assert.equal(uid,12010);
  if(op==='key-start') {
    mkdirSync(key,{mode:0o700});
    const {privateKey}=generateKeyPairSync('ed25519');
    writeFileSync(pem,privateKey.export({format:'pem',type:'pkcs8'}),{mode:0o600,flag:'wx'});
    return;
  }
  file(key,0o700,'isDirectory');
  file(pem,0o600);
  if(op==='key-stop') { rmSync(key,{recursive:true}); return; }
  assert.equal(op,'key-check');
  inaccessible(data+'/PG_VERSION');
  const secret=createPrivateKey(readFileSync(pem));
  const msg=Buffer.from('local fixture');
  assert.ok(verify(null,msg,createPublicKey(secret),sign(null,msg,secret)));
}
try {
  assert.equal(uid,process.getgid());
  assert.deepEqual(readdirSync('/sys/class/net'),['lo']);
  assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
  const status=readFileSync('/proc/self/status','utf8');
  assert.ok(/^NoNewPrivs:\s+1$/m.test(status));
  for (const k of ['CapInh','CapPrm','CapEff','CapBnd','CapAmb'])
    assert.ok(new RegExp('^'+k+':\\s+0+$','m').test(status));
  process.umask(0o077);
  if(uid===12010) keyOwner();
  else await database();
  process.stdout.write('OK\n');
} catch { process.exit(61); }
