// Disposable native fixture only. No bridge or EXECUTE grant in the candidate.
// Simulate the trusted server context expected by require_service and require_admin.
// The test setting is synthetic. No API credentials, DNS, HTTP or provider calls.
import assert from 'node:assert/strict';
import {
  createNativeDatabase, setup, source, fields, readyDraft, submitV2, decideV2,
  claimLink, finishLink, noMatch, admin,
} from '../../advertising-review-hardening/sql/fixture.mjs';

export async function observationDatabase({bridge=true,countConnections=false,privateSocket=false}={}) {
  const db = await createNativeDatabase({countConnections,privateSocket});
  try {
    await setup(db);
    for (const file of ['advertising-lookup-budget-v1/changes.sql','advertising-observation-v1/candidate.sql'])
      await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + source('supabase/releases/' + file) + '\nCOMMIT;');
    if (bridge) await installTestBridge(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

async function installTestBridge(db) {
  for (const [action, length] of [['take', 6], ['read', 7]]) {
    const fn = 'public.observation_' + action;
    const signature = fn + '(' + Array(length).fill('uuid').join(',') + ')';
    const args = Array.from({length}, (_,i) => '$' + (i + 1)).join(',');
    await db.exec(`
      CREATE FUNCTION ${signature} RETURNS jsonb
      LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $fixture$
        SELECT advertising_observation_private.${action}(${args},
          coalesce(current_setting('fixture.lookup_enabled',true),'on')='on')
      $fixture$;
      REVOKE ALL ON FUNCTION ${signature} FROM PUBLIC, anon, authenticated;
      GRANT EXECUTE ON FUNCTION ${signature} TO service_role;
    `);
  }
}

// A real approved draft and completed direct Lookup, counted only in the
// disposable fixture. Return the trusted bridge arguments for the same job.
export async function approvedObservation(db,destinationUrl,options={}) {
  const draft = await readyDraft(db,{...options,creative:fields({destinationUrl})});
  const pending = (await submitV2(db,draft)).review;
  const review = (await decideV2(db,pending)).review;
  const claim = await claimLink(db,review,{mode:'admin'});
  assert.equal(claim.outcome,'claimed');
  assert.equal(claim.job.source,'lookup');
  await finishLink(db,review,claim.job,{mode:'admin',result:noMatch()});
  return [admin.user,admin.identity,review.id,review.version,draft.revision,claim.job.id];
}
