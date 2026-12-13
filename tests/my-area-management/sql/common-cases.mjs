import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const deny = async (operation, codes = ['42501']) => assert.rejects(operation, error => codes.includes(error.code));
const content = title => ({title, description: 'Synthetic local removal test; no actual vacancy.', category: 'logistics',
  countryCode: 'EE', city: 'Paide', locationLabel: null, workplaceType: 'on_site', employmentType: 'permanent', workingTime: 'full_time',
  salaryMin: null, salaryMax: null, salaryCurrency: null, salaryPeriod: null});
export async function commonCases(ctx) {
  const {db, actors: a, callAs, setIdentity, connect, test} = ctx;
  await setIdentity(a.owner, a.ownerIdentity);
  const create = async title => (await callAs(a.owner, 'save_my_job_v1', [a.owner, a.ownerIdentity, crypto.randomUUID(), null, null, content(title), []])).job;
  const command = (job, key = crypto.randomUUID()) => [a.owner, a.ownerIdentity, 'job', job.job_id, job.edit_revision, key];
  const remove = (args, connection = db) => callAs(a.owner, 'remove_my_owner_content_v1', args, 'authenticated', connection);
  const read = args => callAs(a.owner, 'get_my_owner_content_removal_v1', args);
  const rows = async id => (await db.query('SELECT count(*)::int count FROM owner_content_removal_private.receipts WHERE content_id=$1', [id])).rows[0].count;
  const allSignatures = ['public.remove_my_owner_content_v1(uuid,uuid,text,uuid,bigint,uuid)',
    'public.get_my_owner_content_removal_v1(uuid,uuid,text,uuid,bigint,uuid)',
    'public.get_my_removed_content_cleanup_v1(uuid,uuid,text,uuid,bigint,uuid)'];
  await test('removal RPCs allow authenticated role only and private receipts/helpers have no API table access', async () => {
    for (const role of ['anon', 'service_role', 'authenticated']) {
      for (const signature of allSignatures) assert.equal((await db.query('SELECT has_function_privilege($1,$2,\'EXECUTE\') value', [role, signature])).rows[0].value, role === 'authenticated');
      assert.equal((await db.query("SELECT has_table_privilege($1,'owner_content_removal_private.receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') value", [role])).rows[0].value, false);
      assert.equal((await db.query("SELECT has_any_column_privilege($1,'owner_content_removal_private.receipts','SELECT,INSERT,UPDATE,REFERENCES') value", [role])).rows[0].value, false);
    }
  });
  const protectedJob = await create('Protected removal target'), protectedArgs = command(protectedJob);
  await test('read-before-write reports an exact owned not-found command and refuses unknown or foreign targets', async () => {
    const receipt = await read(protectedArgs);
    assert.equal(receipt.state, 'not_found'); assert.equal(receipt.removed_at, null); assert.equal(receipt.files_remaining, 0);
    assert.equal(receipt.request_key, protectedArgs[5]); assert.equal(await rows(protectedJob.job_id), 0);
    await deny(() => read([...protectedArgs.slice(0, 3), crypto.randomUUID(), ...protectedArgs.slice(4)]));
    await deny(() => callAs(a.peer, 'get_my_owner_content_removal_v1', [a.peer, a.peerIdentity, ...protectedArgs.slice(2)]));
  });
  await test('forged account, active-profile switch, foreign content and non-user JWT cannot remove the target', async () => {
    await deny(() => callAs(a.peer, 'remove_my_owner_content_v1', protectedArgs));
    await deny(() => callAs(a.peer, 'remove_my_owner_content_v1', [a.peer, a.peerIdentity, ...protectedArgs.slice(2)]));
    for (const role of ['anon', 'service_role']) await deny(() => callAs(a.owner, 'remove_my_owner_content_v1', protectedArgs, role));
    await setIdentity(a.owner, a.otherIdentity);
    try {await deny(() => remove(protectedArgs));} finally {await setIdentity(a.owner, a.ownerIdentity);}
    assert.equal(await rows(protectedJob.job_id), 0);
  });
  await test('banned and deleted accounts fail under the retained locked account authority before a deletion', async () => {
    await db.query("UPDATE auth.users SET banned_until=clock_timestamp()+interval '1 hour' WHERE id=$1", [a.owner]);
    try {await deny(() => remove(protectedArgs));} finally {await db.query('UPDATE auth.users SET banned_until=NULL WHERE id=$1', [a.owner]);}
    await db.query('UPDATE auth.users SET deleted_at=clock_timestamp() WHERE id=$1', [a.owner]);
    try {await deny(() => remove(protectedArgs));} finally {await db.query('UPDATE auth.users SET deleted_at=NULL WHERE id=$1', [a.owner]);}
    assert.equal(await rows(protectedJob.job_id), 0);
  });
  let edited;
  await test('stale revision refuses removal without a receipt or canonical row mutation', async () => {
    edited = (await callAs(a.owner, 'save_my_job_v1', [a.owner, a.ownerIdentity, crypto.randomUUID(), protectedJob.job_id,
      protectedJob.edit_revision, content('Updated before deletion'), []])).job;
    await deny(() => remove(protectedArgs), ['40001']);
    assert.equal(await rows(protectedJob.job_id), 0);
    const stored = await callAs(a.owner, 'get_my_job_v1', [a.owner, a.ownerIdentity, protectedJob.job_id]);
    assert.equal(stored.edit_revision, edited.edit_revision); assert.equal(stored.content.title, 'Updated before deletion');
  });
  const exact = command(edited);
  await test('a lost removal reply is recovered by the exact durable read receipt; same-key replay changes nothing', async () => {
    const receipt = await remove(exact);
    assert.equal(receipt.state, 'removed'); assert.equal(receipt.content_id, edited.job_id);
    assert.equal(receipt.expected_revision, edited.edit_revision); assert.equal(receipt.files_remaining, 0);
    assert.match(receipt.removed_at, /^\d{4}-\d\d-\d\dT.*Z$/);
    assert.deepEqual(await read(exact), receipt); assert.deepEqual(await remove(exact), receipt);
    assert.equal(await rows(edited.job_id), 1);
    await deny(() => remove([...exact.slice(0, 5), crypto.randomUUID()]), ['40001']);
    await deny(() => read([...exact.slice(0, 4), String(BigInt(exact[4]) + 1n), exact[5]]), ['40001']);
    await deny(() => remove([...exact.slice(0, 3), crypto.randomUUID(), ...exact.slice(4)]), ['40001']);
  });
  await test('native concurrent identical requests produce one receipt and an identical response', async () => {
    const job = await create('Concurrent identical deletion'), args = command(job), c1 = await connect(), c2 = await connect();
    const replies = await Promise.all([remove(args, c1), remove(args, c2)]);
    assert.deepEqual(replies[0], replies[1]); assert.equal(await rows(job.job_id), 1);
  });
  await test('native competing request keys for one target have exactly one winner', async () => {
    const job = await create('Concurrent different keys'), args = command(job), c1 = await connect(), c2 = await connect();
    const replies = await Promise.allSettled([remove(args, c1), remove([...args.slice(0, 5), crypto.randomUUID()], c2)]);
    assert.equal(replies.filter(value => value.status === 'fulfilled').length, 1);
    assert.equal(replies.find(value => value.status === 'rejected').reason.code, '40001'); assert.equal(await rows(job.job_id), 1);
  });
  await test('a canonical edit whose statement starts before removal commits waits and then rejects the fresh tombstone', async () => {
    const job = await create('No resurrection race'), args = command(job), c1 = await connect(), c2 = await connect();
    await c1.query('BEGIN');
    await c1.query('SET LOCAL ROLE authenticated');
    await c1.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role','authenticated',true)", [a.owner]);
    await c1.query('SELECT public.remove_my_owner_content_v1($1,$2,$3,$4,$5,$6)', args);
    const pid = (await c2.query('SELECT pg_backend_pid() value')).rows[0].value;
    const updating = c2.query("UPDATE public.jobs SET title='Attempted revival' WHERE id=$1", [job.job_id])
      .then(value => ({value}), error => ({error}));
    let waiting = false;
    try {
      for (let n = 0; n < 100; n++) {
        const state = (await db.query('SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1', [pid])).rows[0];
        if (state?.wait_event_type === 'Lock') {waiting = true; break;}
        await new Promise(resolve => setTimeout(resolve, 5));
      }
      assert(waiting, 'the second native connection must really wait on the first row lock');
    } finally {await c1.query('COMMIT');}
    const result = await updating; assert(result.error, 'the waiting edit must not revive deleted content');
    assert(['42501', '40001'].includes(result.error.code), result.error.message);
    assert.equal((await db.query('SELECT title FROM public.jobs WHERE id=$1', [job.job_id])).rows[0].title, 'No resurrection race');
  });
  await test('private removal receipts are immutable, including privileged attempted replacement', async () => {
    await deny(() => db.query('UPDATE owner_content_removal_private.receipts SET retained_files=0 WHERE content_id=$1', [edited.job_id]), ['55000']);
    await deny(() => db.query('DELETE FROM owner_content_removal_private.receipts WHERE content_id=$1', [edited.job_id]), ['55000']);
  });
}
