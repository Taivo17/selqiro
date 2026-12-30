// Owner-only fault injection. Remove exactly one disposable lease or revoke
// the fixture administrator. Neither path removes the original usage receipt.
import assert from 'node:assert/strict';

export async function verifyWithdrawal(db,action,{binding,check,one,admin,original,invoke}) {
  const remove = ['remove_lease','check_removed'].includes(action);
  if (action==='remove_lease' || action==='revoke_admin') {
    const b = await binding(db);
    assert.equal(await check(db,b),'CURRENT');
    if (remove) {
      // Record the original deadline independently so expiry cannot explain a refusal.
      await db.exec(`BEGIN; SET LOCAL synchronous_commit=on;
        CREATE TABLE advertising_observation_private.removed_lease AS
        SELECT reservation_id,check_id,issued_at,expires_at
        FROM advertising_observation_private.reservations WITH NO DATA;
        REVOKE ALL ON advertising_observation_private.removed_lease
          FROM PUBLIC,anon,authenticated,service_role`);
      await one(db,`WITH removed AS (
        DELETE FROM advertising_observation_private.reservations
        WHERE reservation_id=$1 AND check_id=$2 AND expires_at>clock_timestamp()
        RETURNING reservation_id,check_id,issued_at,expires_at)
        INSERT INTO advertising_observation_private.removed_lease
        SELECT * FROM removed RETURNING true AS removed`,[b.reservation_id,b.check_id]);
      await db.exec('COMMIT');
    } else {
      await one(db,`UPDATE public.admin_users SET is_active=false
        WHERE user_id=$1 AND is_active RETURNING true AS revoked`,[admin.user]);
    }
  }

  const table = remove ? 'removed_lease' : 'reservations';
  const inspect = async () => one(db,`SELECT p.*,u.is_active,
      (SELECT count(*)::int FROM advertising_observation_private.reservations) AS leases
    FROM advertising_observation_private.prior_decision p
    JOIN advertising_observation_private.${table} a USING(reservation_id,check_id)
    JOIN advertising_review_private.reviews r ON r.id=p.review_id
      AND r.version=p.approved_version AND r.draft_revision=p.revision
      AND r.status='approved' AND r.decided_by=$1 AND advertising_review_private.is_current(r)
    JOIN public.admin_users u ON u.user_id=r.decided_by
    JOIN advertising_link_safety_private.jobs j ON j.id=p.check_id AND j.review_id=p.review_id
      AND j.snapshot_sha256=r.snapshot_sha256 AND j.draft_revision=p.revision
      AND j.destination_sha256=encode(sha256(convert_to($2::text,'UTF8')),'hex')
      AND j.state='completed' AND j.result->>'verdict'='no_known_threats'
      AND (j.result->>'expiresAt')::bigint>floor(extract(epoch FROM clock_timestamp())*1000)
    JOIN advertising_observation_private.clock_state c ON c.singleton AND c.event_count=1
    JOIN advertising_observation_private.usage_events e ON e.issued_at=a.issued_at
      AND e.check_key=advertising_observation_private.usage_key(c.salt,'check',p.check_id::text)
    WHERE a.expires_at>clock_timestamp()
      AND NOT EXISTS(SELECT 1 FROM advertising_observation_private.destination_hold)
      AND (SELECT count(*) FROM advertising_observation_private.usage_events)=1`,[admin.user,original]);
  const prior = await inspect();
  assert.equal(prior.is_active,remove);
  assert.equal(prior.leases,remove ? 0 : 1);
  const args=[admin.user,admin.identity,prior.review_id,prior.approved_version,prior.revision,prior.check_id];
  assert.equal(await invoke(db,'observation_read',[...args,prior.reservation_id]),null);
  assert.equal(await invoke(db,'observation_take',args),null);
  assert.deepEqual(await inspect(),prior);
  return remove ? 'AUTH REMOVED' : 'AUTH REVOKED';
}
