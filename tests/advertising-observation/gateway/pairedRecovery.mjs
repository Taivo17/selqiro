// Test broker only. The server supplies the current session and synthetic
// provider. The panel never sends an actor, URL, target hash or case label.
import helpers from '../../helpers/jobs-public-loader.cjs';
import {recoveryHandles} from './redirectStatus.mjs';

const load = helpers.loader();
const {isOperationId} = load('src/entities/advertising-observation/model/confirmation.ts');
const {readCaseAction} = load('src/entities/advertising-observation/model/redirectReview.ts');

function bind({caseKey,reference},session,provider,authority) {
  const reply = (value,operationId) => Object.freeze(operationId===undefined
    ? {caseKey,value} : {caseKey,value,operationId});
  const active = signal => signal instanceof AbortSignal && !signal.aborted;
  return Object.freeze({
    caseKey,reference,
    async read(signal) {
      if (!active(signal)) return reply(null);
      const review = await authority.reviewRedirectCase(await session());
      return reply(active(signal) && review?.record.reference===reference ? review : null);
    },
    async run(input,signal,operationId) {
      const action = readCaseAction(input);
      if (!active(signal) || !action) return reply(false);
      if (action.kind==='recheck' && operationId===undefined)
        return reply(await authority.recheckCase(await session(),action,provider,signal));
      if (action.kind!=='confirm' || !isOperationId(operationId)) return reply(false);
      const done = await authority.confirmCase(await session(),action,signal,operationId);
      return reply(active(signal) && done,operationId);
    },
    async check(input,signal) {
      if (!active(signal) || !input || typeof input!=='object' || Array.isArray(input) ||
          Reflect.ownKeys(input).length!==1 ||
          !Object.hasOwn(input,'operationId')) return reply(null);
      const {operationId} = input;
      if (!isOperationId(operationId)) return reply(null);
      const result = await authority.confirmationResult(await session(),{operationId});
      return reply(active(signal) ? result : null,operationId);
    },
  });
}

export async function recoveryCases(db,session,provider,authorityFor) {
  try {
    const handles = await recoveryHandles(db,await session());
    return Object.freeze((handles ?? []).map(item =>
      bind(item,session,provider,authorityFor(item.caseKey))));
  } catch {return Object.freeze([]);}
}
