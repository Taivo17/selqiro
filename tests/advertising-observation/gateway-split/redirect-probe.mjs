// Trusted fixture driver. Use the same observation authority, budget, 302
// interpreter and status path as the existing redirect tests. Only synthetic
// provider answers and the connection to the independent test site are local.
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import helpers from '../../helpers/jobs-public-loader.cjs';
import {redirectBudget} from '../gateway/redirectBudget.mjs';
import {observeTransition} from '../gateway/redirectIssuer.mjs';
import {redirectOrigin} from './witness.mjs';
import {verifyConfirmation} from './confirmation-probe.mjs';
import {verifyAcrossRestart} from './restart-check.mjs';

const load=helpers.loader();
const {currentLease}=load('src/server/advertising-destination/authority.ts');
const {AD_LINK_SAFETY_POLICY_VERSION:policyVersion}=load('src/entities/advertising-link-safety/model/protocol.ts');
export const redirectModes=['safe-control','initial','late','initial-rollback','late-rollback'];
const firstOnly={tcp:1,http:1,valid:1,final:0};

// Force a real transaction rollback at the warning write. A sequence proves
// we reached that write exactly once even though its transaction rolled back.
async function interruptWarning(db) {
  await db.exec([
    'CREATE SEQUENCE advertising_observation_private.warning_attempts;',
    'CREATE FUNCTION advertising_observation_private.skip_warning() RETURNS trigger LANGUAGE plpgsql AS $$',
    'BEGIN',
    '  IF NEW.revoked THEN',
    "    PERFORM nextval('advertising_observation_private.warning_attempts');",
    '    RETURN NULL;',
    '  END IF;',
    '  RETURN NEW;',
    'END $$;',
    'CREATE TRIGGER skip_warning BEFORE UPDATE ON advertising_observation_private.fixture_redirect',
    'FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.skip_warning();',
  ].join('\n'));
  return async()=>{
    const attempts=await db.query('SELECT is_called,last_value::int AS n FROM advertising_observation_private.warning_attempts');
    assert.deepEqual(attempts.rows,[{is_called:true,n:1}]);
    await db.exec('DROP TRIGGER skip_warning ON advertising_observation_private.fixture_redirect');
  };
}

function answer(safe,late,source) {
  let checks=0,reads=0,proof,threats=0;
  function warning() {
    threats++;
    const threat=fixture.threat(Date.now());
    return {...threat,expiresAt:threat.checkedAt+180000};
  }
  const provider={
    async check(request) {
      assert.equal(++checks,1);
      const {checkId}=request;
      assert.ok(isDeepStrictEqual(request,{checkId,fromCheckId:source,destinationUrl:fixture.next}));
      proof={...request,policyVersion,result:(safe || late)?fixture.clear(Date.now()):warning()};
      return proof;
    },
    async read(key) {
      assert.ok(proof && key===proof.checkId);
      reads++;
      return late && reads===4 ? {...proof,result:warning()} : proof;
    },
  };
  return {provider,verify(){
    assert.equal(checks,1);
    assert.equal(threats,safe?0:1);
    assert.equal(reads,safe?6:late?4:0);
    return {hop:proof.checkId,checks,reads,threats};
  }};
}

// One dedicated process per hop. The independent origin must witness the 302
// on the first socket before the trusted issuer can reserve the next check.
async function chain(ctx,budget,provider,safe,late) {
  const {db,args,setup,child,startLeg,snapshot}=ctx;
  const origin=await redirectOrigin(child);
  const direct={
    take:()=>invoke(db,'observation_take',args),
    read:key=>invoke(db,'observation_read',[...args,key]),
  };
  const legs=[];
  let error;
  async function launch(config,binding,transport,signal,capture) {
    try {
      assert.ok(!signal.aborted && binding===setup.binding);
      const {witness}=config;
      const leg={signal,transport,witness};
      let mode;
      if (!witness) {
        assert.ok(!legs.length && typeof capture==='function' && transport===direct);
        mode='offer';
        leg.arm=(socket,raw)=>origin.arm(socket,currentLease(raw,Date.now()),capture);
      } else {
        assert.ok(legs.length===1 && !capture && transport!==direct);
        mode=safe?'landing':'late';
      }
      const result=await startLeg(mode,leg);
      if (!witness) {
        await origin.confirm();
        assert.deepEqual(await snapshot(),firstOnly);
      }
      legs.push(mode);
      return result;
    } catch (e) {error=e;throw e;}
  }
  const outcome=await observeTransition(launch,origin,{},setup.binding,direct,
    {budget,provider},AbortSignal.timeout(22_000));
  // observeTransition intentionally translates exceptions to a safe refusal.
  // Never allow such a refusal to masquerade as a successful test.
  if (error) throw error;
  assert.deepEqual(legs,safe?['offer','landing']:late?['offer','late']:['offer']);
  return outcome;
}

export async function runRedirect(ctx) {
  const {db,setup,mode,positive,sites,snapshot}=ctx;
  const safe=mode==='safe-control',late=mode.startsWith('late'),rollback=mode.endsWith('-rollback');
  const source=setup.binding.checkId;
  // Only count connections opened by the trusted budget itself as authorized.
  // Require a one-for-one change in the server log for every such client.
  let issuerSessions=0;
  const budget=await redirectBudget({...db,connect:async()=>{
    const baseline=db.accepted();
    const client=await db.connect();
    assert.equal(db.accepted(),baseline+1);
    issuerSessions++;
    return client;
  }});
  const verifyFailure=rollback?await interruptWarning(db):null;
  const mock=answer(safe,late,source);
  await positive();
  const baseline=db.accepted();
  const counts=()=>[db.accepted()-baseline-issuerSessions,...sites.map(s=>s.hits-1)];
  const outcome=await chain(ctx,budget,mock.provider,safe,late);
  const reason=safe?'manual_review_required':late?'authority_changed':
    rollback?'redirect_checks_required':'threat_reported';
  assert.deepEqual(outcome,{reason,redirectCount:1,canNavigate:false,publishable:false});
  const {hop,checks,reads,threats}=mock.verify();
  const origin=await snapshot();
  assert.deepEqual(origin,safe?{tcp:2,http:2,valid:1,final:1}:firstOnly);
  assert.ok(issuerSessions>0);
  const forbidden=counts();
  assert.deepEqual(forbidden,[0,0,0]);
  await positive();
  assert.deepEqual(counts(),[1,1,1]);

  if (verifyFailure) await verifyFailure();
  const result=await db.query(
    'SELECT parent_id,grant_id,revoked FROM advertising_observation_private.fixture_redirect WHERE check_id=$1',[hop]);
  assert.equal(result.rowCount,1);
  const {parent_id:parent,grant_id:grant,revoked}=result.rows[0];
  assert.equal(Boolean(grant),late || safe);
  assert.equal(revoked,!safe && !rollback);
  let restart=null,confirmation;
  if (!safe) {
    if (late) assert.equal(await budget.active(parent,hop,grant),false);
    // Retire only the temporary test lease. The durable hold must stand alone.
    const retired=await db.query(
      'DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[parent]);
    assert.equal(retired.rowCount,1);
    restart=await verifyAcrossRestart(db,{source,hop,saved:!rollback});
    if (ctx.confirmation) {
      assert.equal(mode,'initial');
      confirmation=await verifyConfirmation(db,{source,hop,mode:ctx.confirmation});
    }
    assert.deepEqual(await snapshot(),firstOnly);
    assert.deepEqual(sites.map(s=>s.hits),[2,2]);
    mock.verify();
  }
  const [postgres,controlA,controlB]=forbidden;
  return {mode,reason,witnessedStatus:302,origin,checks,reads,threats,issuerSessions,
    forbidden:{postgres,controlA,controlB},controlsBeforeAndAfter:true,restart,confirmation,
    canNavigate:false,publishable:false};
}
