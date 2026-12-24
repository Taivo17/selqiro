'use strict';
// Local fixtures only. Load the real policy, direct authority and observation
// loop before lockdown. No module name, page or target comes from a caller.
const {loader} = module.require('../../helpers/jobs-public-loader.cjs');
const {lease, id, first} = module.require('../../advertising-destination/lease-fixture.cjs');
const base = 'src/server/advertising-destination/';
const fixtures = Object.freeze([
  'plain', 'active', 'meta', 'sameOrigin', 'crossOrigin', 'loop', 'invalid',
  'denied', 'revoked', 'changed', 'expired', 'interrupted',
]);

function syntheticResponse(name, assess) {
  const page = html => ({kind:'page', assessment:assess(Buffer.from(html, 'utf8'))});
  const move = location => ({kind:'redirect', status:302, location});
  switch (name) {
    case 'plain':
    case 'changed': return page('<html><body>Local example</body></html>');
    case 'active': return page('<html><body><script>void 0</script></body></html>');
    case 'meta': return page('<html><head><meta http-equiv="refresh" content="0;url=/next"></head></html>');
    case 'invalid': return page('<html><body>Unfinished');
    case 'sameOrigin': return move('/next');
    case 'crossOrigin': return move('https://other.example.com/next');
    case 'loop': return move('/offer#again');
    default: throw new Error('unexpected_exchange');
  }
}

function createObserver() {
  const steps = [];
  const pin = Object.freeze({address:'192.0.2.1', family:4});
  const parent = new AbortController();
  let selected;
  const load = loader({
    [base+'network.ts']:{
      async resolvePublicAddress(host, signal) {
        steps.push('dns');
        if (host !== new URL(first).hostname || signal.aborted) return null;
        if (selected === 'interrupted') parent.abort();
        return pin;
      },
    },
    [base+'exchange.ts']:{
      async exchangePinnedPage(target, address, signal) {
        steps.push('https');
        if (target !== first || address !== pin || signal.aborted) return {kind:'rejected'};
        return syntheticResponse(selected, assessLandingPage);
      },
    },
  });
  const {assessLandingPage} = load(base+'landing.ts');
  const {directObservationAuthority} = load(base+'directAuthority.ts');
  const {inspectReservedDestination} = load(base+'observe.ts');
  let used = false;
  return async function observe(fixture) {
    if (used) throw new Error('observer_consumed');
    used = true;
    if (!fixtures.includes(fixture)) throw new Error('unknown_fixture');
    selected = fixture;
    const plan = lease();
    if (fixture === 'expired') plan.expiresAt = Date.now() - 1;
    const binding = {reviewId:id(1), reviewVersion:id(2), draftRevision:id(3), checkId:id(4)};
    const authority = directObservationAuthority(binding, {
      async take() {
        steps.push('take');
        return fixture === 'denied' ? null : JSON.parse(JSON.stringify(plan));
      },
      async read(key) {
        steps.push('read');
        if (key !== plan.reservationId || (fixture === 'revoked' && steps.includes('dns'))) return null;
        const copy = JSON.parse(JSON.stringify(plan));
        if (fixture === 'changed' && steps.includes('https')) copy.lookup.check.id = id(5);
        return copy;
      },
    });
    const result = await inspectReservedDestination(authority, parent.signal);
    return {result, steps};
  };
}

module.exports = {createObserver, fixtures};
