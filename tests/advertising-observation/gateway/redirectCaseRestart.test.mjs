import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {Socket} from 'node:net';
import {dirname} from 'node:path';

const require = createRequire(import.meta.url);

// This mode runs in a fresh JS process with no original issuer, observation
// handle or request. Only the local disposable database survives the restart.
async function serveOnce() {
  const {port,user,identity} = JSON.parse(readFileSync(0,'utf8'));
  assert.ok(Number.isInteger(port) && port>0 && port<=65535);
  const connectSocket = Socket.prototype.connect;
  let unexpected = 0;
  Socket.prototype.connect = function(...args) {
    if (Number(args[0])!==port || args[1]!=='127.0.0.1') {
      unexpected++;
      throw Error('unexpected_connection');
    }
    return connectSocket.apply(this,args);
  };
  const {Client} = require('pg');
  const {resumeRedirectBudget} = await import('./redirectBudget.mjs');
  async function connect() {
    const client = new Client({host:'127.0.0.1',port,user:'postgres',database:'postgres',
      connectionTimeoutMillis:3000,query_timeout:5000});
    await client.connect();
    return client;
  }
  const session = await connect();
  try {
    const issuer = await resumeRedirectBudget({port,connect,query:(...args) => session.query(...args)});
    const result = await issuer.findRedirectCase({user,identity});
    assert.equal(unexpected,0);
    process.stdout.write(JSON.stringify(result));
  } finally {await session.end();}
}

// Resolve the driver loaded by createNativeDatabase without duplicating its
// environment-specific install path. Never inherit credentials or app state.
function restarted(port,{user,identity}) {
  const drivers = Object.keys(require.cache).filter(path => path.endsWith('/pg/lib/index.js'));
  assert.equal(drivers.length,1);
  const modules = dirname(dirname(dirname(drivers[0])));
  const output = execFileSync(process.execPath,[import.meta.filename,'--fresh-reader'],{
    env:{NODE_PATH:modules},input:JSON.stringify({port,user,identity}),
    encoding:'utf8',timeout:12000,maxBuffer:16384,
  });
  return JSON.parse(output);
}

async function persisted(db) {
  const {rows} = await db.query(`
    SELECT h.xmin::text,sha256(convert_to(to_jsonb(h)::text,'UTF8')) AS digest,
      (SELECT count(*)::int FROM advertising_observation_private.reservations) AS leases,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) AS redirects,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS rechecks,
      (SELECT count(*)::int FROM advertising_observation_private.usage_events) AS observations
    FROM advertising_observation_private.destination_hold h
  `);
  assert.equal(rows.length,1);
  const {leases,redirects,rechecks,observations} = rows[0];
  assert.deepEqual([leases,redirects,rechecks,observations],[0,0,0,1]);
  return rows;
}

if (process.argv[2]==='--fresh-reader') {
  await serveOnce();
} else {
  const {test} = await import('node:test');
  const {observe,verify} = await import('./redirectRecoveryFixture.mjs');
  const {admin} = await import('../../advertising-review-hardening/sql/fixture.mjs');

  test('a restarted service rediscovers the same hold with only the active reviewer session',
    {timeout:45000},async t => {
      const {db,gateway,command} = await observe(t,false);
      const before = await persisted(db);
      const first = restarted(db.port,admin);
      assert.match(first.reference,/^[0-9A-F]{12}$/);
      assert.equal(first.status.blocked,true);
      assert.equal(first.status.canNavigate,false);
      assert.equal(first.status.publishable,false);
      assert.deepEqual(await persisted(db),before);
      await verify(db,gateway,command,2,true);

      // execFileSync waits for exit before starting the next issuer.
      const second = restarted(db.port,admin);
      assert.ok(second.status.asOf>first.status.asOf);
      assert.deepEqual(second,{reference:first.reference,status:{...first.status,asOf:second.status.asOf}});
      assert.deepEqual(await persisted(db),before);
      await verify(db,gateway,command,2,true);

      await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
      assert.equal(restarted(db.port,admin),null);
      assert.deepEqual(await persisted(db),before);
      await verify(db,gateway,command,2,true);
    });
}
