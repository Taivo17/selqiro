// Disposable issuer only. No provider, original lease, warning receipt or
// review ID is transferred to the restarted process.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {Socket} from 'node:net';
import {dirname,join} from 'node:path';
import {admin} from '../../advertising-review-hardening/sql/fixture.mjs';
import {lockTarget,targetHash} from '../gateway/redirectProvider.mjs';

async function readOnce() {
  const {socketPath,user,identity}=JSON.parse(readFileSync(0,'utf8'));
  assert.match(socketPath,/^\/tmp\/selqiro-advertising-fixture-[A-Za-z0-9]{6}\/\.s\.PGSQL\.5432$/);
  let connections=0,unexpected=0;
  const original=Socket.prototype.connect;
  Socket.prototype.connect=function(...args) {
    if (args[0]!==socketPath || args[1]!==undefined) {
      unexpected++;
      throw Error('unexpected_reader_connection');
    }
    connections++;
    return original.apply(this,args);
  };
  const {Client}=createRequire(import.meta.url)(join(process.env.ADVERTISING_NATIVE_PG_RUNTIME,'pg'));
  const {resumeRedirectBudget}=await import('../gateway/redirectBudget.mjs');
  async function connect() {
    const client=new Client({host:dirname(socketPath),port:5432,user:'postgres',database:'postgres',
      options:'-c default_transaction_read_only=on',connectionTimeoutMillis:3000,query_timeout:5000});
    await client.connect();
    return client;
  }
  const session=await connect();
  try {
    const issuer=await resumeRedirectBudget({socketPath,connect,query:(...args)=>session.query(...args)});
    const found=await issuer.findRedirectCase({user,identity});
    assert.ok(found && found.status.blocked && !found.status.canNavigate && !found.status.publishable);
    assert.ok(found.status.next==='wait' || found.status.next==='recheck');
    assert.equal(await issuer.findRedirectCase({user,identity:randomUUID()}),null);
    assert.equal(unexpected,0);
    assert.equal(connections,3);
    process.stdout.write(JSON.stringify(found));
  } finally {await session.end();}
}

function readFresh(socketPath) {
  const {user,identity}=admin;
  const result=execFileSync(process.execPath,[import.meta.filename,'--fresh-reader'],{
    env:{ADVERTISING_NATIVE_PG_RUNTIME:process.env.ADVERTISING_NATIVE_PG_RUNTIME,LANG:'C',TZ:'UTC'},
    input:JSON.stringify({socketPath,user,identity}),encoding:'utf8',timeout:12000,
    killSignal:'SIGKILL',maxBuffer:8192,stdio:'pipe',
  });
  return JSON.parse(result);
}

// The normal admission check runs before the reservation is consulted.
// A held target is rejected without consulting the lookup clock or backoff.
// Database errors propagate. Neither a missing lease nor an exception passes.
async function assertDenied(db) {
  const client=await db.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY');
    assert.equal(await lockTarget(client),false);
  } finally {
    try {await client.query('ROLLBACK');} finally {await client.end();}
  }
}

// Ensure the persisted hold is bound to the exact hop and that the source
// remains approved and unexpired. Never log the binding or the row digests.
async function snapshot(db,{source,hop,saved}) {
  const {rows}=await db.query(`
    SELECT sha256(convert_to(jsonb_build_array(h.xmin::text,to_jsonb(h),j.xmin::text,to_jsonb(j))::text,'UTF8')) AS digest
    FROM advertising_observation_private.destination_hold h
    JOIN advertising_link_safety_private.jobs j ON j.id=h.case_source
    JOIN advertising_review_private.reviews r ON r.id=j.review_id AND r.draft_revision=j.draft_revision
    WHERE h.case_source=$1 AND h.case_hop=$2 AND h.destination_sha256=$3 AND h.witness IS NOT NULL
      AND h.response_status=302 AND (h.warning_until>0)=$4 AND h.ticket IS NOT NULL AND h.recovery IS NULL
      AND r.status='approved' AND j.state='completed' AND j.result->>'verdict'='no_known_threats'
      AND (j.result->>'expiresAt')::bigint>floor(extract(epoch FROM statement_timestamp())*1000)::bigint
      AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.reservations)
      AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.fixture_redirect)
      AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.fixture_recheck)
      AND NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs WHERE destination_sha256=$3)
      AND (SELECT count(*) FROM advertising_observation_private.usage_events)=1
      AND (SELECT reservations FROM advertising_link_safety_private.lookup_budget WHERE singleton)=2
  `,[source,hop,targetHash,saved]);
  assert.ok(rows.length===1 && rows[0].digest.length===32,'missing bound hold or unexpected lookup');
  return rows[0].digest;
}

export async function verifyAcrossRestart(db,input) {
  const original=await snapshot(db,input);
  const reason=input.saved?'threat':'unverified';
  const inspect=async()=>{
    await assertDenied(db);
    const found=readFresh(db.socketPath);
    assert.equal(found.status.reason,reason);
    assert.ok((await snapshot(db,input)).equals(original),'hold or source changed');
    return found;
  };
  const before=await inspect();
  await db.restart();
  const after=await inspect();
  assert.ok(before.reference===after.reference && after.status.asOf>before.status.asOf,'case not recovered');
  return {reason,postgresRestarted:true,sameCase:true,blockedBeforeAndAfter:true,
    admissionDeniedBeforeAndAfter:true,foreignIdentityDenied:true,rechecks:0};
}

if (process.argv[2]==='--fresh-reader') await readOnce().catch(()=>process.exit(1));
