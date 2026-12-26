// Disposable PostgreSQL only. Both reviews, direct Lookup results and leases
// go through the ordinary fixture. We seed two *synthetic* prior 302 holds
// after their wait has elapsed, without a network call or a pending grant.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {admin,ids,invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import {redirectBudget} from './redirectBudget.mjs';

async function heldCase(db,sourceUrl,redirectUrl,owner) {
  const args = await approvedObservation(db,sourceUrl,owner);
  const [, ,reviewId,reviewVersion,draftRevision,checkId] = args;
  const lease = await invoke(db,'observation_take',args);
  assert.equal(lease?.checkedDestinationUrl,sourceUrl);
  const targetHash = createHash('sha256').update(redirectUrl).digest('hex');
  const redirectId = randomUUID();
  // Seal each witness against its own live binding and retire the original
  // lease atomically. No in-memory issuer or lease survives the restart.
  const seeded = await db.query(`
    WITH lease AS (
      DELETE FROM advertising_observation_private.reservations
      WHERE reservation_id=$1 AND check_id=$2 AND issued_at<=clock_timestamp() AND expires_at>clock_timestamp()
      RETURNING check_id,binding,floor(extract(epoch FROM issued_at)*1000)::bigint AS observed
    )
    INSERT INTO advertising_observation_private.destination_hold
      (destination_sha256,case_source,case_hop,ticket,recover_after,observed_at,response_status,witness)
    SELECT $3,check_id,$4,sha256(uuid_send(gen_random_uuid())),1,observed,302,
      advertising_observation_private.route_seal(binding,$4,observed,302,$3)
    FROM lease
    RETURNING upper(left(encode(sha256(convert_to('case-display-v1','UTF8')||uuid_send(case_hop)),'hex'),12)) AS reference
  `,[lease.reservationId,checkId,targetHash,redirectId]);
  assert.equal(seeded.rowCount,1);
  const command = {...admin,reviewId,reviewVersion,draftRevision,checkId,redirectId,requestId:randomUUID()};
  return {args,sourceUrl,redirectUrl,targetHash,command,reference:seeded.rows[0].reference};
}

export async function pairedFixture(t) {
  const db = await observationDatabase();
  t.after(() => db.close());
  await redirectBudget(db);
  const first = await heldCase(db,fixture.first,fixture.next);
  const second = await heldCase(db,'https://store.example.com/offer','https://store.example.com/final',
    {user:ids.businessUser,identity:ids.businessIdentity});
  assert.notEqual(first.command.reviewId,second.command.reviewId);
  assert.notEqual(first.reference,second.reference);
  return {db,first,second};
}
