import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as horse from '../../../supabase/repairs/20261108_horse_lifecycle/tests/fixture.mjs';

export async function horseCases({db,actors,setIdentity,callAs,test}) {
  const {owner,ownerIdentity,peer,peerIdentity}=actors;
  await setIdentity(owner,ownerIdentity);
  const scalar=async(sql,args=[])=>(await db.query(sql,args)).rows[0].value;
  const activity=id=>callAs(owner,'get_my_horse_offer_lifecycle_v1',[owner,ownerIdentity,id]);
  const args=(id,revision,key=crypto.randomUUID())=>[owner,ownerIdentity,'horse_offer',id,revision,key];
  const remove=command=>callAs(owner,'remove_my_owner_content_v1',command);
  const read=command=>callAs(owner,'get_my_owner_content_removal_v1',command);
  const denied=async action=>assert.rejects(action,error=>['42501','40001','55000'].includes(error.code));
  async function published(count=1) {
    const prepared=await horse.prepare(horse.content(),Array.from({length:count},(_,i)=>({...horse.newImage(),isPrimary:i===0})));
    for(let i=0;i<count;i++)await horse.readyImage(prepared,i);
    await horse.publish(prepared); return {prepared,id:prepared.horse_offer_id};
  }
  async function ownerCount(id) {
    return (await horse.asActor(owner,`SELECT count(*)::integer value FROM public.get_my_marketplace_items_v1(100,0,'all','',NULL)
      WHERE content_type='horse_offer' AND content_id=$1`,[id])).rows[0].value;
  }

  await test('horse removal hides the exact item, preserves event lineage and retires gallery before cleanup',async()=>{
    const h=await published(),other=await published(),before=await activity(h.id);
    assert.equal(await ownerCount(h.id),1);
    const events=await scalar('SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) value FROM public.horse_offer_publication_events e WHERE horse_offer_id=$1',[h.id]);
    const image=(await db.query('SELECT * FROM public.horse_offer_images WHERE horse_offer_id=$1',[h.id])).rows[0];
    const command=args(h.id,before.edit_revision),result=await remove(command);
    assert.equal(result.state,'removed');assert(result.files_remaining>0);
    assert.equal(await scalar('SELECT count(*)::integer value FROM owner_content_removal_private.receipts WHERE content_type=\'horse_offer\' AND content_id=$1',[h.id]),1);
    assert.equal(await scalar('SELECT status value FROM public.horse_offers WHERE id=$1',[h.id]),'archived');
    assert.equal(await ownerCount(h.id),0);assert.equal(await ownerCount(other.id),1);
    assert.equal(await scalar('SELECT count(*)::integer value FROM public.horse_offer_images WHERE horse_offer_id=$1',[h.id]),0);
    assert.equal(await scalar('SELECT count(*)::integer value FROM horse_publication_private.gallery WHERE horse_offer_id=$1',[h.id]),0);
    assert.deepEqual(await scalar('SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) value FROM public.horse_offer_publication_events e WHERE horse_offer_id=$1',[h.id]),events);
    assert.equal(await horse.isPublic(h.id),false);
    assert.equal(await callAs(null,'get_public_horse_offer_v1',[h.id],'anon'),null);
    assert.equal(await horse.service('get_public_horse_media_binding_v1',[h.prepared.attempt_id,0]),null);
    assert.equal(await callAs(owner,'get_my_horse_media_binding_v1',[owner,ownerIdentity,h.prepared.attempt_id,0]),null);
    await denied(()=>activity(h.id));await denied(()=>horse.ownerRead(h.prepared));
    assert.deepEqual(await read(command),result);assert.deepEqual(await remove(command),result);
    await denied(()=>db.query("UPDATE public.horse_offers SET status='published' WHERE id=$1",[h.id]));
    await denied(()=>db.query(`INSERT INTO public.horse_offer_images(id,horse_offer_id,identity_id,uploaded_by_user_id,
      original_url,medium_url,thumb_url,storage_path,sort_order,is_primary) VALUES($1,$2,$3,$4,$5,$6,$7,$8,0,true)`,
      [crypto.randomUUID(),h.id,ownerIdentity,owner,image.original_url,image.medium_url,image.thumb_url,image.storage_path]));
    await denied(()=>callAs(owner,'set_my_horse_offer_status_v1',[owner,ownerIdentity,h.id,before.edit_revision,before.source_status,before.active_until,'active']));
  });

  await test('horse removal checks current identity and revision before touching gallery',async()=>{
    const h=await published(),before=await activity(h.id),command=args(h.id,before.edit_revision);
    await denied(()=>callAs(peer,'remove_my_owner_content_v1',[peer,peerIdentity,...command.slice(2)]));
    await db.query('UPDATE public.horse_offers SET title=title||\' newer\' WHERE id=$1',[h.id]);
    await denied(()=>remove(command));
    assert.equal(await scalar('SELECT count(*)::integer value FROM public.horse_offer_images WHERE horse_offer_id=$1',[h.id]),1);
    assert.equal(await scalar('SELECT count(*)::integer value FROM owner_content_removal_private.receipts WHERE content_type=\'horse_offer\' AND content_id=$1',[h.id]),0);
    assert.equal((await read(command)).state,'not_found');
  });

  await test('horse removal closes a prepared edit and keeps both its exact cleanup paths and published history',async()=>{
    const h=await published(),ownerSnapshot=await horse.ownerRead(h.prepared);
    const prepared=await horse.prepare(horse.content('sale',{offerId:h.id,title:'Not republished'}),[
      ...ownerSnapshot.images.map(image=>({imageId:image.id,isPrimary:image.is_primary})),
      {...horse.newImage(),isPrimary:false},
    ],{offerId:h.id,revision:ownerSnapshot.edit_revision});
    const before=await activity(h.id);await remove(args(h.id,before.edit_revision));
    assert.equal(await scalar('SELECT state value FROM horse_publication_private.commands WHERE attempt_id=$1',[prepared.attempt_id]),'cancelled');
    assert.equal(await scalar('SELECT state value FROM listing_publication_private.attempts WHERE id=$1',[prepared.attempt_id]),'cancelled');
    const unqueued=await scalar(`SELECT count(*)::integer value FROM listing_publication_private.objects o
      LEFT JOIN listing_publication_private.cleanup q ON q.object_id=o.id AND q.bucket_id=o.bucket_id AND q.object_path=o.object_path
      WHERE o.attempt_id=$1 AND q.object_id IS NULL`,[prepared.attempt_id]);
    assert.equal(unqueued,0);await denied(()=>horse.publish(prepared));
    assert.equal(await ownerCount(h.id),0);
  });
}
