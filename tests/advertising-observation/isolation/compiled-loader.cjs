'use strict';
// Used only in the temporary tree by the observer and the lease fixture.
// One process, one observer. All imports finish before the first input byte.
const base = 'src/server/advertising-destination/';
const load = name => module.require('../../'+name.slice(0, -3)+'.js');
exports.loader = function loader(overrides = {}) {
  for (const [name, methods] of Object.entries(overrides)) {
    if (name !== base+'network.ts' && name !== base+'exchange.ts') throw new Error('unexpected_override');
    Object.assign(load(name), methods);
  }
  return load;
};
