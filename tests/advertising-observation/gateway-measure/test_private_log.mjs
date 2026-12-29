// Memory only. Public output contains counts, never marker strings or data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {creative,pgPrivacy,probeLog,scanLog} from './private_log.mjs';

const db = '/tmp/db-owner';
const user = '90000000-0000-4000-8000-000000000001';
const url = 'https://shop.example.com/offer';
const expected = [url,...Object.values(creative),user];
const settings = Object.fromEntries(pgPrivacy.split(' -c ').slice(1).map(pair=>pair.split('=')));
assert.equal(settings.log_min_messages,'log');
assert.equal(settings.log_parameter_max_length_on_error,'0');
assert.equal(settings.log_min_error_statement,'panic');
assert.equal(settings.log_error_verbosity,'terse');
assert.equal(settings.log_statement,'none');
const config = {...settings,log_connections:'on',log_line_prefix:'fixture-'};

function mockClient(fault) {
  const values = [];
  return {host:db,user:'fixture',values,async query(sql,[param]) {
    if (sql.includes('pg_settings')) {
      assert.deepEqual(new Set(param),new Set(Object.keys(config)));
      const rows = Object.entries(config).map(([name,setting])=>({name,setting}));
      if (fault==='missing') rows.pop();
      if (fault==='wrong') rows[0].setting='debug5';
      return {rows};
    }
    assert.equal(sql,'SELECT $1::integer');
    values.push(param);
    if (fault==='success') return {rows:[]};
    const msg = fault==='no_echo'?'invalid':'invalid '+param;
    throw Object.assign(new Error(msg),{code:fault==='wrong_code'?'22023':'22P02'});
  }};
}

const boot = 'database system is ready to accept connections';
const arrival = 'connection received: host=[local]';
const stop = ['received fast shutdown request','database system is shut down'];
const recovery = ['received immediate shutdown request','database system is shut down',
  'redo starts at 0/1234','redo done at 0/2345',boot];
const log = (rows,tail='\n')=>Buffer.from(rows.map(s=>'fixture-LOG:  '+s).join('\n')+tail);
const plain = [boot,arrival,arrival,...stop];
const resumed = [boot, ...Array(6).fill(arrival),...recovery,arrival,arrival,...stop];
const original = {lstatSync:fs.lstatSync,openSync:fs.openSync,fstatSync:fs.fstatSync,
  readFileSync:fs.readFileSync,closeSync:fs.closeSync};
const {getuid,getgid} = process;
let invalid = 0;
try {
  process.getuid = process.getgid = ()=>1000;
  let buffer, meta;
  fs.lstatSync = path=>({isDirectory:()=>path===db,uid:1000,mode:0o700});
  fs.openSync = (path,flags)=>{
    assert.equal(path,db+'/server.log');
    assert.ok(flags&fs.constants.O_NOFOLLOW);
    return 17;
  };
  fs.fstatSync = fd=>({isFile:()=>fd===17,uid:1000,nlink:1,mode:0o600,size:buffer.length,...meta});
  fs.readFileSync = fd=>{assert.equal(fd,17);return buffer;};
  fs.closeSync = fd=>assert.equal(fd,17);

  const client = mockClient();
  assert.equal(await probeLog(client),true);
  assert.deepEqual(client.values,expected);
  for (const fault of ['missing','wrong','success','no_echo','wrong_code']) {
    await assert.rejects(probeLog(mockClient(fault)),{message:'PRIVATE_PROBE_STOP'});
    invalid++;
  }
  function scan(data,count=2,restarted=false,stat={}) {
    buffer = data;
    meta = stat;
    return scanLog(db,count,restarted);
  }
  function reject(...args) {
    assert.throws(()=>scan(...args),{message:'PRIVATE_LOG_STOP'});
    invalid++;
  }
  assert.equal(scan(log(plain)),true);
  assert.equal(scan(log(resumed),8,true),true);
  for (const value of [...expected,'/changed','/offer','other.example.com','Local offer',
      user.replaceAll('-',''),user.slice(0,-3)+'103','STATEMENT: SELECT 1','parameters: $1']) {
    reject(log([boot,arrival,value,arrival,...stop]));
  }
  for (const value of expected) {
    const hex = Buffer.from(value).toString('hex');
    const pct = hex.replace(/../g,s=>'%'+s);
    for (const encoded of [hex,pct,pct.replaceAll('%','%25'),hex.replace(/../g,s=>'\\u00'+s),
      ...['','a','ab'].map(prefix=>Buffer.from(prefix+value+'end').toString('base64'))]) {
      reject(log([boot,arrival,encoded,arrival,...stop]));
    }
  }
  reject(Buffer.alloc(0));
  reject(log(plain,''));
  reject(log(plain.slice(0,-1)));
  reject(log(plain),3);
  reject(log(plain),2,true);
  reject(log(resumed),8,false);
  reject(log(resumed.filter(s=>!s.startsWith('redo done'))),8,true);
  reject(log([boot,arrival,arrival,...recovery,'\0',...stop]),2,true);
  reject(Buffer.concat([Buffer.from([0xff]),log(plain)]));
  for (const stat of [{mode:0o644},{uid:1001},{nlink:2},{size:1},{size:1048577}]) {
    reject(log(plain),2,false,stat);
  }
} finally {
  Object.assign(process,{getuid,getgid});
  Object.assign(fs,original);
}
console.log('PRIVATE_LOG_UNIT_PASS invalid='+invalid);
