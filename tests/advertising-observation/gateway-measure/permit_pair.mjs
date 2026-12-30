// Disposable owner only. Hold the existing URL lock until both independent
// sessions are inside the real issuer. No timing assumption picks a winner.
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {setTimeout as wait} from 'node:timers/promises';
import {invoke} from './tests/advertising-review-hardening/sql/fixture.mjs';
import {tryArm} from './pending.mjs';

const socket = '/tmp/db-owner';
const uuid = value => typeof value === 'string' &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value);

async function connect(client) {
  await client.connect();
  await client.query('SET ROLE postgres; SET search_path=pg_catalog');
  const {rows} = await client.query(`SELECT pg_backend_pid() AS pid,
    current_setting('listen_addresses')='' AND current_setting('unix_socket_directories')=$1
    AND current_setting('data_directory')=$2 AND inet_client_addr() IS NULL
    AND inet_server_addr() IS NULL AND session_user='fixture' AND current_database()='postgres'
    AND current_setting('transaction_isolation')='read committed' AS local`,[socket,socket+'/data']);
  assert.ok(rows.length===1 && rows[0].local===true && rows[0].pid===client.processID);
  return rows[0].pid;
}

async function witness(db,owner,pids,action) {
  // The second caller may queue behind the first on the review row.
  // Require two actual lock waits with a direct or transitive path to us.
  const deadline = performance.now()+1250;
  while (performance.now()<deadline) {
    await db.query('SELECT pg_stat_clear_snapshot()');
    const {rows} = await db.query(`SELECT pid,pg_blocking_pids(pid) AS blockers
      FROM pg_stat_activity WHERE pid=ANY($1::int[]) AND backend_type='client backend'
        AND state='active' AND wait_event_type='Lock' AND starts_with(query,$2)`,
      [pids,'SELECT public.observation_'+action+'(']);
    if (rows.length===2 && rows.some(r=>r.blockers.includes(owner)) &&
        rows.every(r=>r.blockers.length>0 && r.blockers.every(id=>
          id===owner || (id!==r.pid && pids.includes(id))))) return;
    await wait(5);
  }
  throw new Error('PAIR_OVERLAP_MISSING');
}

async function compete(db,args,action,attempt) {
  assert.ok(process.getuid()===1000 && process.getgid()===1000);
  assert.deepEqual(readdirSync('/sys/class/net'),['lo']);
  assert.ok(Array.isArray(args) && args.length===6 && args.every(uuid));
  const {Client} = createRequire(import.meta.url)('/opt/driver/node_modules/pg');
  const clients = [0,1].map(()=>new Client({host:socket,port:5432,user:'fixture',database:'postgres',
    connectionTimeoutMillis:3000,query_timeout:3000}));
  let pending;
  try {
    const connected = await Promise.allSettled(clients.map(connect));
    assert.ok(connected.every(r=>r.status==='fulfilled'));
    const pids = connected.map(r=>r.value);
    await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED');
    try {
      const {rows} = await db.query(`SELECT pg_backend_pid() AS owner,pg_advisory_xact_lock(
        hashtextextended('advertising-link-safety-url:'||destination_sha256||':web-risk-lookup-v1',0))
        FROM advertising_link_safety_private.jobs WHERE id=$1::uuid AND review_id=$2::uuid
        AND draft_revision=$3::uuid AND state='completed' AND policy_version='web-risk-lookup-v1'`,
        [args[5],args[2],args[4]]);
      assert.ok(rows.length===1 && new Set([...pids,rows[0].owner]).size===3);
      pending = Promise.allSettled(clients.map(attempt));
      await witness(db,rows[0].owner,pids,action);
    } finally {
      // The owner changed no data. Release the barrier on every exit.
      await db.exec('ROLLBACK');
    }
    const pair = await pending;
    assert.ok(pair.every(r=>r.status==='fulfilled'));
    return pair.map(r=>r.value);
  } finally {
    await pending;
    const closed = await Promise.allSettled(clients.map(client=>client.end()));
    assert.ok(closed.every(r=>r.status==='fulfilled'));
  }
}

export async function takePair(db,args) {
  const pair = await compete(db,args,'take',client=>invoke(db,'observation_take',args,{client}));
  assert.equal(pair.filter(plan=>plan===null).length,1);
  const plan = pair.find(value=>value!==null);
  assert.ok(uuid(plan?.reservationId) && plan.saved?.reviewId===args[2] &&
    plan.saved.reviewVersion===args[3] && plan.saved.draftRevision===args[4] &&
    plan.lookup?.check?.id===args[5]);
  return plan;
}

export async function armPair(db,b,one) {
  assert.ok(uuid(b.reservation_id) && b.check_id===b.args[5] &&
    b.review_id===b.args[2] && b.revision===b.args[4]);
  const pair = await compete(db,b.args,'read',client=>tryArm({
    query:(...params)=>client.query(...params),exec:sql=>client.query(sql)
  },b,one));
  assert.equal(pair.filter(armed=>armed===true).length,1);
  assert.equal(pair.filter(armed=>armed===false).length,1);
}
