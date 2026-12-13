import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {seedServiceJob} from './service-job-cases.mjs';

export async function mediaConcurrencyCases(ctx) {
  const {db, connect, test, callAs} = ctx;
  const svc = await import('../../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
  async function heldRemoval(item) {
    const connection = await connect();
    await connection.query('BEGIN');
    await connection.query('SET LOCAL ROLE authenticated');
    await connection.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role','authenticated',true)", [item.user]);
    await connection.query('SELECT public.remove_my_owner_content_v1($1,$2,$3,$4,$5,$6)',
      [item.user,item.identity,item.type,item.id,item.revision,crypto.randomUUID()]);
    return connection;
  }
  async function assertWaiting(pid) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const state = (await db.query('SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1', [pid])).rows[0];
      if (state?.wait_event_type === 'Lock') return;
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    assert.fail('the competing native statement must be observed waiting on a lock');
  }

  await test('a gallery insert started before removal commits waits, then rejects the fresh tombstone without adding a photo', async () => {
    const [item] = await seedServiceJob(ctx);
    const image = (await db.query('SELECT to_jsonb(i) value FROM public.service_images i WHERE service_id=$1 LIMIT 1', [item.id])).rows[0].value;
    image.id = crypto.randomUUID();
    const writer = await connect(), pid = (await writer.query('SELECT pg_backend_pid() value')).rows[0].value;
    const removal = await heldRemoval(item);
    // The full retained image row has valid identity/URL/source metadata. Only
    // its fresh primary key differs; this exercises the actual INSERT trigger.
    const writing = writer.query('INSERT INTO public.service_images SELECT * FROM json_populate_record(NULL::public.service_images,$1::json)', [JSON.stringify(image)])
      .then(value => ({value}), error => ({error}));
    try {await assertWaiting(pid);} finally {await removal.query('COMMIT');}
    const result = await writing;
    assert.equal(result.error?.code, '42501', result.error?.message); assert.equal(result.error.message, 'owner_content_removed');
    assert.equal((await db.query('SELECT count(*)::int n FROM public.service_images WHERE service_id=$1', [item.id])).rows[0].n,0);
  });

  await test('an actual prepare RPC started during removal waits and cannot mint a new command after deletion commits', async () => {
    const [item] = await seedServiceJob(ctx), key = crypto.randomUUID();
    const writer = await connect(), pid = (await writer.query('SELECT pg_backend_pid() value')).rows[0].value;
    const removal = await heldRemoval(item);
    const args = [item.user,item.identity,key,item.id,item.revision,svc.content({serviceId:item.id,title:'Concurrent prepared edit'}),
      JSON.stringify([]),JSON.stringify(svc.shownPolicies)];
    const preparing = callAs(item.user,'prepare_my_service_publication_v1',args,'authenticated',writer)
      .then(value => ({value}), error => ({error}));
    try {await assertWaiting(pid);} finally {await removal.query('COMMIT');}
    const result = await preparing;
    assert(result.error); assert(['40001','42501'].includes(result.error.code), result.error.message);
    assert.equal((await db.query('SELECT count(*)::int n FROM service_publication_private.commands WHERE request_key=$1', [key])).rows[0].n,0);
    assert.equal(await callAs(item.user,'get_public_service_v1',[item.id]),null);
  });
}
