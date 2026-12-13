// Native fixture content only: no hosted database, media provider or user data.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const uuid = () => crypto.randomUUID();
const rows = async (db, sql, args = []) => (await db.query(sql, args)).rows;
const rejected = work => assert.rejects(work, error => ['40001', '42501'].includes(error.code));
const command = (item, key = uuid(), revision = item.revision) => [item.user, item.identity, item.type, item.id, revision, key];

export async function seedServiceJob(ctx) {
  const {db, actors: a, setIdentity} = ctx;
  const svc = await import('../../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
  await setIdentity(a.owner, a.ownerIdentity);
  const publication = await svc.prepare(svc.content({title: 'Removal fixture photographed service'}), [svc.newImage()]);
  await svc.readyImage(publication); await svc.publish(publication);
  const before = await svc.ownerRead(publication);
  const id = uuid();
  await db.query(`INSERT INTO public.jobs(id,identity_id,created_by_user_id,title,description,category,workplace_type,
    status,published_at,active_until) VALUES($1,$2,$3,'Removal fixture job','Synthetic fixture content','other','on_site',
    'published',clock_timestamp()-interval '1 day',clock_timestamp()+interval '1 month')`, [id,a.ownerIdentity,a.owner]);
  return [
    {type: 'service', id: publication.service_id, revision: before.edit_revision, user: a.owner, identity: a.ownerIdentity, publication, before},
    {type: 'job', id, revision: '1', user: a.owner, identity: a.ownerIdentity},
  ];
}

export async function serviceJobCases(ctx) {
  const {db, callAs, checks = [], actors: a} = ctx;
  const svc = await import('../../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
  const [service, job] = await seedServiceJob(ctx);
  const call = (item, name, args) => callAs(item.user, name, args);
  const remove = (item, args = command(item)) => call(item, 'remove_my_owner_content_v1', args);
  const read = (item, args) => call(item, 'get_my_owner_content_removal_v1', args);
  for (const item of [service,job]) {
    await rejected(() => remove(item, command(item, uuid(), String(Number(item.revision) + 1))));
    assert.equal((await rows(db, 'SELECT count(*)::int AS n FROM owner_content_removal_private.receipts WHERE content_type=$1 AND content_id=$2', [item.type,item.id]))[0].n,0);
  }
  checks.push('service/job stale revision rejects deletion without a tombstone');
  const events = await rows(db, 'SELECT * FROM service_publication_private.events WHERE service_id=$1 ORDER BY id', [service.id]);
  const commands = await rows(db, 'SELECT * FROM service_publication_private.commands WHERE service_id=$1 ORDER BY attempt_id', [service.id]);
  const pendingEdit = await svc.prepare(svc.content({serviceId: service.id, title: 'Prepared before removal'}), [svc.newImage()],
    {serviceId: service.id, revision: service.revision});
  await svc.readyImage(pendingEdit);
  const serviceArgs = command(service), serviceReceipt = await remove(service, serviceArgs);
  assert.equal(serviceReceipt.state,'removed'); assert.ok(serviceReceipt.files_remaining > 0);
  assert.deepEqual(await read(service, serviceArgs), serviceReceipt);
  assert.deepEqual(await rows(db, 'SELECT * FROM service_publication_private.events WHERE service_id=$1 ORDER BY id', [service.id]),events);
  assert.deepEqual((await rows(db, 'SELECT * FROM service_publication_private.commands WHERE service_id=$1 ORDER BY attempt_id', [service.id]))
    .filter(row => row.attempt_id !== pendingEdit.attempt_id),commands);
  const storedService = (await rows(db, 'SELECT status,image_url,edit_revision::text FROM public.services WHERE id=$1', [service.id]))[0];
  assert.equal(storedService.status,'archived'); assert.equal(storedService.image_url,null);
  assert.equal((await rows(db, 'SELECT count(*)::int AS n FROM public.service_images WHERE service_id=$1', [service.id]))[0].n,0);
  assert.equal((await rows(db, 'SELECT count(*)::int AS n FROM service_publication_private.gallery WHERE service_id=$1', [service.id]))[0].n,0);
  const queue = await rows(db, `SELECT q.reason FROM listing_publication_private.cleanup q JOIN listing_publication_private.objects o ON o.id=q.object_id
    JOIN service_publication_private.commands c ON c.attempt_id=o.attempt_id WHERE c.service_id=$1 AND o.kind='web'`, [service.id]);
  assert.ok(queue.some(row => row.reason === 'published_image_removed'));
  checks.push('service removal preserves immutable history and retires managed photo membership into the accepted cleanup ledger');
  const cancelled=(await rows(db,`SELECT c.state AS command_state,a.state AS attempt_state
    FROM service_publication_private.commands c JOIN listing_publication_private.attempts a ON a.id=c.attempt_id
    WHERE c.attempt_id=$1`,[pendingEdit.attempt_id]))[0];
  assert.equal(cancelled.command_state,'cancelled');assert.equal(cancelled.attempt_state,'cancelled');
  assert.equal((await rows(db,`SELECT count(*)::int AS n FROM listing_publication_private.objects o
    WHERE o.attempt_id=$1 AND NOT EXISTS(SELECT 1 FROM listing_publication_private.cleanup q WHERE q.object_id=o.id)`,[pendingEdit.attempt_id]))[0].n,0);
  checks.push('service removal cancels prepared photo edits and durably queues their exact unfinished objects');
  for (const reader of ['get_my_service_publication_snapshot_v1','get_my_service_publication_snapshot_v2','get_my_service_activity_v1'])
    await rejected(() => call(service, reader, [service.user,service.identity,service.id]));
  for (const reader of ['get_my_service_publications_v1','get_my_service_publications_v2']) {
    const page = await call(service, reader, [service.user,service.identity,200,0]);
    assert.ok(page.items.every(item => item.service_id !== service.id));
    assert.equal(Number(page.total_count),page.items.length);
  }
  assert.equal(await callAs(service.user,'get_public_service_v1',[service.id]),null);
  await rejected(() => call(service,'renew_my_service_activity_v1',[service.user,service.identity,service.id,new Date(Date.now()+86400000).toISOString()]));
  await rejected(() => call(service,'set_my_service_activity_v1',[service.user,service.identity,service.id,storedService.edit_revision,'archived','published']));
  await assert.rejects(() => svc.publish(pendingEdit),error=>error.code==='55000'&&/publication_attempt_closed/.test(error.message));
  await rejected(() => svc.prepare(svc.content({serviceId: service.id}),[],{serviceId: service.id,revision: storedService.edit_revision}));
  await rejected(() => db.query('UPDATE public.services SET status=\'published\' WHERE id=$1',[service.id]));
  const historical = await svc.publish(service.publication);
  assert.equal(historical.state,'published','an immutable completed operation remains a historical receipt');
  assert.equal((await rows(db,'SELECT status FROM public.services WHERE id=$1',[service.id]))[0].status,'archived');
  assert.equal(await callAs(service.user,'get_public_service_v1',[service.id]),null);
  checks.push('completed service request replay preserves historical receipt without restoring removed content');
  checks.push('removed services disappear from owner/public reads and cannot be edited, renewed or republished from an old prepared command');

  const jobArgs = command(job), jobReceipt = await remove(job,jobArgs);
  assert.equal(jobReceipt.state,'removed'); assert.equal(jobReceipt.files_remaining,0);
  assert.deepEqual(await read(job,jobArgs),jobReceipt);
  const storedJob = (await rows(db,'SELECT status,edit_revision::text FROM public.jobs WHERE id=$1',[job.id]))[0];
  assert.equal(storedJob.status,'closed'); assert.equal(storedJob.edit_revision,'2');
  await rejected(() => call(job,'get_my_job_v1',[job.user,job.identity,job.id]));
  await rejected(() => call(job,'get_my_job_with_location_v2',[job.user,job.identity,job.id]));
  const jobPage = await call(job,'get_my_jobs_v1',[job.user,job.identity,50,null]);
  assert.ok(jobPage.items.every(item => item.job_id !== job.id));
  assert.equal(await callAs(job.user,'get_public_job_v1',[job.id]),null);
  await rejected(() => call(job,'set_my_job_status_v1',[job.user,job.identity,uuid(),job.id,'2','closed','published']));
  // Even an otherwise no-op mutation cannot mint a fresh successful edit receipt
  // for a removed job; the request-insert fence covers its no-UPDATE branch.
  await rejected(() => call(job,'set_my_job_status_v1',[job.user,job.identity,uuid(),job.id,'2','closed','closed']));
  await rejected(() => db.query('UPDATE public.jobs SET title=\'Revived\' WHERE id=$1',[job.id]));
  checks.push('job removal is a separate durable state and owner/public/read-location/status/no-op-write paths refuse resurrection');

  const legacy = uuid();
  await db.query(`INSERT INTO public.services(id,identity_id,title,category,status,image_url) VALUES($1,$2,
    'Legacy removal fixture','transport_roadside','draft','https://legacy.invalid/service/fixture.webp')`,[legacy,a.ownerIdentity]);
  const legacyItem={type:'service',id:legacy,revision:'1',user:a.owner,identity:a.ownerIdentity};
  const legacyReceipt=await remove(legacyItem);
  assert.equal(legacyReceipt.state,'removed'); assert.equal(legacyReceipt.files_remaining,1);
  assert.equal((await rows(db,'SELECT retained_files FROM owner_content_removal_private.receipts WHERE content_type=\'service\' AND content_id=$1',[legacy]))[0].retained_files,1);
  checks.push('unverified legacy media is counted honestly and never passed to physical deletion');

  const draft=uuid();
  await db.query(`INSERT INTO public.jobs(id,identity_id,created_by_user_id,title,description,category,workplace_type)
    VALUES($1,$2,$3,'Draft removal fixture','Synthetic draft','other','on_site')`,[draft,a.ownerIdentity,a.owner]);
  await remove({type:'job',id:draft,revision:'1',user:a.owner,identity:a.ownerIdentity});
  const draftStored=(await rows(db,'SELECT status,published_at,active_until FROM public.jobs WHERE id=$1',[draft]))[0];
  assert.equal(draftStored.status,'draft'); assert.equal(draftStored.published_at,null); assert.equal(draftStored.active_until,null);
  checks.push('draft removal does not invent publication dates or violate canonical draft constraints');
  return {checks,service,job};
}
