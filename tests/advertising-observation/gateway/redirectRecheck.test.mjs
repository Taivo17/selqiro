import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {ids,invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {observe,verify,elapse,policyVersion} from './redirectRecoveryFixture.mjs';

for (const stage of ['initial','late']) {
  test('witnessed redirect alone supports independent recovery after '+stage+' warning rollback',
    {timeout:30000},async t => {
      const {db,gateway,command,parent,grant,args} = await observe(t,stage==='late');
      const slots = await resumeRedirectBudget(db);
      const calls = [];
      const provider = {
        async check(request,signal) {
          calls.push({request:{...request},live:signal instanceof AbortSignal && !signal.aborted});
          return {...request,policyVersion,result:fixture.clear(Date.now())};
        },
      };
      assert.equal(await slots.confirmRedirect(command),false);
      assert.equal(await slots.recheckRedirect(command,provider),false);
      await verify(db,gateway,command,2,true);
      await elapse(db);
      const changed = [
        {user:ids.user,identity:ids.identity},{user:ids.user},{identity:ids.identity},
        {reviewId:randomUUID()},{reviewVersion:randomUUID()},{draftRevision:randomUUID()},
        {checkId:randomUUID()},{redirectId:randomUUID()},{destinationUrl:fixture.next},
      ];
      for (const edit of changed) {
        assert.equal(await slots.recheckRedirect({...command,...edit},provider),false);
      }
      assert.equal(calls.length,0);
      await verify(db,gateway,command,2,true);
      assert.equal(await slots.recheckRedirect(command,provider),true);
      assert.equal(calls.length,1);
      const fresh = calls[0].request.checkId;
      assert.ok(fresh);
      assert.ok(![command.checkId,command.redirectId,command.requestId,parent,grant].includes(fresh));
      assert.deepEqual(calls[0],{live:true,request:{
        checkId:fresh,fromCheckId:command.checkId,destinationUrl:fixture.next,
      }});

      // Neither a fresh provider reply nor a different confirmation releases
      // the hold. A second issuer has to reread the committed result.
      const verifier = await resumeRedirectBudget(db);
      for (const edit of [...changed,{requestId:randomUUID()}]) {
        assert.equal(await verifier.confirmRedirect({...command,...edit}),false);
      }
      await verify(db,gateway,command,3,true);
      assert.equal(await verifier.confirmRedirect(command),true);
      assert.equal(await verifier.recheckRedirect(command,provider),false);
      assert.equal(calls.length,1);
      assert.equal(await verifier.claim(parent,command.redirectId),null);
      if (grant) assert.equal(await verifier.active(parent,command.redirectId,grant),false);
      assert.equal(await invoke(db,'observation_read',[...args,parent]),null);
      assert.equal(await invoke(db,'observation_take',args),null);
      await verify(db,gateway,command,3,false);
    });
}
