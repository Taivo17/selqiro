// Standalone guard tests. No real process, database, log or socket access.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {pgPrivacy} from './private_log.mjs';
import {restartFixture} from './restart_owner.mjs';

const db = '/tmp/db-owner', data = db+'/data', socket = db+'/.s.PGSQL.5432';
const recovery = [
  'received immediate shutdown request',
  'database system was not properly shut down; automatic recovery in progress',
  'redo starts at 0/1234',
  'redo done at 0/2345',
  'database system is ready to accept connections',
];
const encode = lines => Buffer.from(lines.map(s => 'fixture-LOG:  '+s+'\n').join(''));
// The old log always contains a valid sequence. It must never count.
const old = encode(recovery);

async function exercise({lines=recovery, fault}={}) {
  let state = 'running';
  const calls = [];
  function ctl(cmd, ...args) {
    calls.push([cmd, ...args]);
    state = args.at(-1)==='stop' ? 'stopped' : 'restarted';
  }
  const arrivals = () => state===fault ? 7 : 6;
  const file = () => ({dev:1, ino:state==='restarted' && fault==='newDir' ? 3 : 2,
                       size:old.length});
  const {readFileSync, existsSync} = fs;
  const {getuid, getgid} = process;
  try {
    process.getuid = process.getgid = () => 1000;
    fs.existsSync = () => state!=='stopped' || fault==='pidFileLeft';
    fs.readFileSync = path => {
      if (path===db+'/server.log') {
        if (state==='running') return old;
        return Buffer.concat([fault==='changedPrefix' ? Buffer.alloc(old.length) : old, encode(lines)]);
      }
      if (path!==data+'/postmaster.pid') throw new Error('unexpected path');
      const pid = state==='restarted' && fault!=='samePid' ? 33 : 22;
      return [pid, data, 1, 5432, db, ''].join('\n');
    };
    syncBuiltinESMExports();
    await restartFixture({ctl, data, db, socket, arrivals, file});
  } finally {
    Object.assign(fs, {readFileSync, existsSync});
    Object.assign(process, {getuid, getgid});
    syncBuiltinESMExports();
  }
  return calls;
}

const calls = await exercise();
assert.equal(calls.length, 2);
assert.deepEqual(calls[0], ['pg_ctl','-D',data,'-m','immediate','-w','stop']);
assert.deepEqual(calls[1].slice(0,6), ['pg_ctl','-D',data,'-l',db+'/server.log','-o']);
assert.ok(calls[1][6].startsWith("-h '' -p 5432 -k "+db+' '));
assert.ok(calls[1][6].endsWith(pgPrivacy) && pgPrivacy.length>0);
assert.deepEqual(calls[1].slice(7), ['-w','start']);

const invalid = [
  ...recovery.map((_, i) => ({lines:recovery.filter((_, n) => n!==i)})),
  {lines:[]}, {lines:[...recovery, recovery[4]]},
  {lines:[recovery[0], recovery[2], recovery[1], ...recovery.slice(3)]},
  ...[4,6].map(v => ({lines:[...recovery, 'listening on IPv'+v+' address']})),
  ...['running','restarted','samePid','newDir','pidFileLeft','changedPrefix'].map(fault => ({fault})),
];
for (const sample of invalid) {
  await assert.rejects(exercise(sample), {code:'ERR_ASSERTION'});
}
assert.equal(invalid.length, 16);
console.log('RESTART_UNIT_PASS invalid=16');
