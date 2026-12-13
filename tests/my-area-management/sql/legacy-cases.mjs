import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const uuid = () => crypto.randomUUID();
let sequence = 9007199254741100n;
const id = () => (++sequence).toString();
const refused = (run,codes=['42501']) => assert.rejects(run,error => codes.includes(error.code));

export async function legacyCases(ctx) {
  const {db,callAs,actors:a,setIdentity,test,connect} = ctx;
  await setIdentity(a.owner,a.ownerIdentity);
  const rows = async (sql,args=[]) => (await db.query(sql,args)).rows;
  async function seed({priced=false,photo=false}={}) {
    const target=id();
    await db.query('BEGIN');
    try {
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role','authenticated',true)",[a.owner]);
      if(priced) await db.query('SET LOCAL ROLE selqiro_listing_final_writer_v1');
      await db.query(`INSERT INTO public.listings(id,user_id,created_by_user_id,identity_id,title,status,active_until,
        image,price_kind,price_amount,currency) VALUES($1,$2,$2,$3,'Legacy removal fixture','active',clock_timestamp()+interval '1 month',
        $4,$5,$6,$7)`,[target,a.owner,a.ownerIdentity,photo?'https://legacy.invalid/photo.webp':null,priced?'fixed':null,priced?'12.50':null,priced?'EUR':null]);
      if(photo) await db.query(`INSERT INTO public.listing_images(listing_id,user_id,original_url,medium_url,thumb_url)
        VALUES($1,$2,'https://legacy.invalid/photo.webp','https://legacy.invalid/photo-medium.webp','https://legacy.invalid/photo-thumb.webp')`,[target,a.owner]);
      await db.query('COMMIT');
    } catch(error) {await db.query('ROLLBACK');throw error;}
    return target;
  }
  const prepare = target => callAs(a.owner,'prepare_my_legacy_listing_removal_v1',[a.owner,a.ownerIdentity,target]);
  const command = (snapshot,key=uuid()) => [a.owner,a.ownerIdentity,snapshot.listing_id,snapshot.revision_hash,key];
  const remove = (args,connection=db) => callAs(a.owner,'remove_my_legacy_listing_v1',args,'authenticated',connection);
  const read = args => callAs(a.owner,'get_my_legacy_listing_removal_v1',args);
  const exists = async target => (await rows('SELECT EXISTS(SELECT 1 FROM public.listings WHERE id=$1) value',[target]))[0].value;
  const count = async target => (await rows('SELECT count(*)::int n FROM owner_content_removal_private.legacy_receipts WHERE listing_id=$1',[target]))[0].n;
  await test('legacy removal exposes only authenticated RPCs and keeps retained URL references private',async()=>{
    const signatures=['public.prepare_my_legacy_listing_removal_v1(uuid,uuid,text)','public.remove_my_legacy_listing_v1(uuid,uuid,text,text,uuid)',
      'public.get_my_legacy_listing_removal_v1(uuid,uuid,text,text,uuid)'];
    for(const role of ['anon','authenticated','service_role']){
      for(const signature of signatures) assert.equal((await rows("SELECT has_function_privilege($1,$2,'EXECUTE') value",[role,signature]))[0].value,role==='authenticated');
      assert.equal((await rows("SELECT has_table_privilege($1,'owner_content_removal_private.legacy_receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') value",[role]))[0].value,false);
    }
  });
  const protectedId=await seed({photo:true}),protectedSnapshot=await prepare(protectedId),protectedArgs=command(protectedSnapshot);
  await test('legacy preparation preserves bigint text precision and binds only the active authorized profile',async()=>{
    assert.deepEqual(await callAs(a.owner,'get_my_managed_listing_v2',[a.owner,a.ownerIdentity,protectedId]),
      {receipt:null,activity:null,images:[]},'the actual owner-status RPC enables the legacy preparation path');
    assert.equal(protectedSnapshot.listing_id,protectedId);assert.match(protectedSnapshot.revision_hash,/^[0-9a-f]{64}$/);
    assert.deepEqual(Object.keys(protectedSnapshot).sort(),['schema_version','actor_user_id','identity_id','listing_id','title','revision_hash'].sort());
    await refused(()=>callAs(a.peer,'prepare_my_legacy_listing_removal_v1',[a.peer,a.peerIdentity,protectedId]));
    await refused(()=>callAs(a.peer,'remove_my_legacy_listing_v1',protectedArgs));
    await setIdentity(a.owner,a.otherIdentity);
    try{await refused(()=>remove(protectedArgs));}finally{await setIdentity(a.owner,a.ownerIdentity);}
    assert.equal((await read(protectedArgs)).state,'not_found');assert.equal(await count(protectedId),0);
  });
  await test('legacy confirmation rejects changed canonical content and changed photo associations without a removal marker',async()=>{
    await db.query("UPDATE public.listings SET title='Changed after confirmation' WHERE id=$1",[protectedId]);
    await refused(()=>remove(protectedArgs),['40001']);
    const fresh=await prepare(protectedId),args=command(fresh);
    await db.query('INSERT INTO public.listing_images(listing_id,user_id,original_url) VALUES($1,$2,$3)',[protectedId,a.owner,'https://legacy.invalid/added.webp']);
    await refused(()=>remove(args),['40001']);assert.equal(await count(protectedId),0);assert.equal(await exists(protectedId),true);
  });
  let removedId,removedArgs;
  await test('legacy deletion removes public content, preserves messages and reports, and truthfully retains unknown image references',async()=>{
    removedId=await seed({photo:true});
    const conversation=id(),report=id(),translation=uuid();
    await db.query(`INSERT INTO public.conversations(id,listing_id,created_by,buyer_id,seller_id,buyer_identity_id,seller_identity_id,
      listing_title_snapshot,listing_image_snapshot,listing_price_snapshot,created_at,updated_at)
      OVERRIDING SYSTEM VALUE VALUES($1,$2,$3,$3,$4,$5,$6,'Historic listing','https://legacy.invalid/photo.webp','12',clock_timestamp(),clock_timestamp())`,
      [conversation,removedId,a.peer,a.owner,a.peerIdentity,a.ownerIdentity]);
    await db.query('INSERT INTO public.conversation_participants(conversation_id,user_id,identity_id) VALUES($1,$2,$3),($1,$4,$5)',
      [conversation,a.peer,a.peerIdentity,a.owner,a.ownerIdentity]);
    const message=(await db.query(`INSERT INTO public.messages(id,conversation_id,sender_id,sender_identity_id,message,created_at,
      listing_id,listing_title,listing_image,listing_price) OVERRIDING SYSTEM VALUE VALUES($1,$2,$3,$4,'Written message survives',clock_timestamp(),$5,'Historic listing','https://legacy.invalid/photo.webp','12') RETURNING id::text`,
      [id(),conversation,a.peer,a.peerIdentity,removedId])).rows[0].id;
    await db.query("INSERT INTO public.reports(id,reporter_id,listing_id,report_type,reason) VALUES($1,$2,$3,'listing','Synthetic moderation history')",[report,a.peer,removedId]);
    await db.query("INSERT INTO public.listing_translations(id,listing_id,language,title) VALUES($1,$2,'en','Legacy translation')",[translation,removedId]);
    removedArgs=command(await prepare(removedId));const reply=await remove(removedArgs);
    assert.equal(reply.state,'removed');assert.equal(reply.files_remaining,3);assert.equal(reply.listing_id,removedId);
    assert.equal(await exists(removedId),false);assert.equal((await rows('SELECT count(*)::int n FROM public.listing_images WHERE listing_id=$1',[removedId]))[0].n,0);
    assert.equal((await rows('SELECT count(*)::int n FROM public.listing_translations WHERE id=$1',[translation]))[0].n,0);
    const keptMessage=(await rows('SELECT message,listing_id,listing_title,listing_image,listing_price FROM public.messages WHERE id=$1',[message]))[0];
    assert.deepEqual(keptMessage,{message:'Written message survives',listing_id:null,listing_title:null,listing_image:null,listing_price:null});
    assert.deepEqual((await rows('SELECT listing_id,listing_title_snapshot,listing_image_snapshot,listing_price_snapshot FROM public.conversations WHERE id=$1',[conversation]))[0],
      {listing_id:null,listing_title_snapshot:null,listing_image_snapshot:null,listing_price_snapshot:null});
    assert.equal((await rows('SELECT reason,listing_id FROM public.reports WHERE id=$1',[report]))[0].listing_id,null);
    assert.equal(JSON.stringify(reply).includes('legacy.invalid'),false);
    assert.equal((await rows('SELECT count(*)::int n FROM public.marketplace_item_projection_v1 WHERE content_type=\'listing\' AND content_id=$1',[removedId]))[0].n,0);
    assert.equal((await callAs(a.owner,'get_public_listing_detail_v1',[removedId])).item,null);
  });
  await test('legacy lost replies reconcile from the exact immutable receipt without a second destructive operation',async()=>{
    const reply=await read(removedArgs);assert.equal(reply.state,'removed');
    assert.deepEqual(await remove(removedArgs),reply);assert.equal(await count(removedId),1);
    await refused(()=>read([...removedArgs.slice(0,3),'f'.repeat(64),removedArgs[4]]),['40001']);
    await refused(()=>remove([...removedArgs.slice(0,4),uuid()]),['40001']);
    await refused(()=>db.query('UPDATE owner_content_removal_private.legacy_receipts SET retained_urls=ARRAY[]::text[] WHERE listing_id=$1',[removedId]),['55000']);
    await refused(()=>db.query('TRUNCATE owner_content_removal_private.legacy_receipts'),['55000']);
  });
  await test('upgraded structured-price legacy listings delete only through the exact final-writer receipt authority',async()=>{
    const target=await seed({priced:true,photo:true});
    await refused(()=>db.query('DELETE FROM public.listings WHERE id=$1',[target]));
    const reply=await remove(command(await prepare(target)));assert.equal(reply.state,'removed');assert.equal(reply.files_remaining,3);assert.equal(await exists(target),false);
  });
  await test('legacy preparation refuses managed-publication rows and the accepted managed deletion remains operational',async()=>{
    const base=await import('../../../supabase/repairs/20261101_listing_primary_image/tests/fixture.mjs');
    const target=id();await base.seedListing(target,{count:0});
    await refused(()=>prepare(target));await refused(()=>remove([a.owner,a.ownerIdentity,target,'f'.repeat(64),uuid()]));
    assert.equal(await count(target),0);
    const reply=await callAs(a.owner,'delete_my_published_listing_v1',[a.owner,a.ownerIdentity,target]);
    assert.equal(reply.content_deleted,true);assert.equal(await exists(target),false);assert.equal(await count(target),0);
  });
  await test('legacy removal is atomic when an unexpected restrictive reference prevents canonical deletion',async()=>{
    const target=await seed({photo:true}),args=command(await prepare(target));
    await db.exec('CREATE TABLE public.owner_removal_fixture_reference(listing_id bigint REFERENCES public.listings(id) ON DELETE RESTRICT)');
    try{
      await db.query('INSERT INTO public.owner_removal_fixture_reference VALUES($1)',[target]);
      await refused(()=>remove(args),['23503']);assert.equal(await count(target),0);assert.equal(await exists(target),true);
      assert.equal((await rows('SELECT count(*)::int n FROM public.listing_images WHERE listing_id=$1',[target]))[0].n,1);
    }finally{await db.exec('DROP TABLE public.owner_removal_fixture_reference');}
  });
  await test('legacy numeric-ID reuse and fresh photo writes are fenced after the deletion receipt commits',async()=>{
    await refused(()=>db.query('INSERT INTO public.listings(id,user_id,identity_id,title) VALUES($1,$2,$3,\'Reused\')',[removedId,a.owner,a.ownerIdentity]),['40001']);
    await refused(()=>db.query('INSERT INTO public.listing_images(listing_id,user_id,original_url) VALUES($1,$2,\'https://legacy.invalid/revived.webp\')',[removedId,a.owner]),['40001']);
    assert.equal(await exists(removedId),false);
  });
  await test('concurrent legacy removal requests resolve to one exact receipt, with different commands conflicting',async()=>{
    const target=await seed(),args=command(await prepare(target)),c1=await connect(),c2=await connect();
    const values=await Promise.all([remove(args,c1),remove(args,c2)]);assert.deepEqual(values[0],values[1]);assert.equal(await count(target),1);
    const other=await seed(),first=command(await prepare(other));
    const outcomes=await Promise.allSettled([remove(first,c1),remove([...first.slice(0,4),uuid()],c2)]);
    assert.equal(outcomes.filter(value=>value.status==='fulfilled').length,1);assert.equal(outcomes.find(value=>value.status==='rejected').reason.code,'40001');
  });
  for(const kind of ['reuse','image']) await test('a legacy '+kind+' statement started during removal waits and sees the committed receipt',async()=>{
    const target=await seed({photo:true}),args=command(await prepare(target)),remover=await connect(),writer=await connect();
    await remover.query('BEGIN');await remover.query('SET LOCAL ROLE authenticated');
    await remover.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role','authenticated',true)",[a.owner]);
    await remover.query('SELECT public.remove_my_legacy_listing_v1($1,$2,$3,$4,$5)',args);
    const pid=(await writer.query('SELECT pg_backend_pid() value')).rows[0].value;
    const writing=(kind==='reuse'
      ? writer.query('INSERT INTO public.listings(id,user_id,identity_id,title) VALUES($1,$2,$3,\'Concurrent reuse\')',[target,a.owner,a.ownerIdentity])
      : writer.query('INSERT INTO public.listing_images(listing_id,user_id,original_url) VALUES($1,$2,\'https://legacy.invalid/concurrent.webp\')',[target,a.owner]))
      .then(value=>({value}),error=>({error}));
    let waiting=false;
    try{
      for(let n=0;n<100;n++){
        if((await rows('SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1',[pid]))[0]?.wait_event_type==='Lock'){waiting=true;break;}
        await new Promise(resolve=>setTimeout(resolve,5));
      }
      assert(waiting,'real overlapping statement required');
    }finally{await remover.query('COMMIT');}
    const result=await writing;assert.equal(result.error?.code,'40001',result.error?.message);assert.equal(await exists(target),false);
  });
}
