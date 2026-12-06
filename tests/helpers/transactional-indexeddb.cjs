'use strict';
// Transactional platform boundary fixture; not a claim of native IndexedDB execution.
module.exports = function transactionalIndexedDB() {
  const records = new Map(), waiting = []; let running = false, exists = false;
  const fixture = {records, quota: false, blocked: false, closed: 0};
  const schedule = () => {if (!running && waiting.length) {running = true; waiting.shift()();}};
  const db = {objectStoreNames: {contains: () => exists}, createObjectStore() {exists = true;}, close() {fixture.closed++;}, transaction() {
    let active = false, finished = false, pending = 0, local; const jobs = [];
    const tx = {abort() {if (finished) return; finished = true; queueMicrotask(() => tx.onabort?.()); if (active) {running = false; schedule();}}, objectStore: () => store};
    const complete = () => setImmediate(() => {
      if (finished || !active || pending) return; finished = true;
      records.clear(); for (const [key, value] of local) records.set(key, value);
      tx.oncomplete?.(); running = false; schedule();
    });
    const request = work => {const r = {}; pending++; const job = () => setImmediate(() => {
      if (finished) return;
      try {r.result = work(); r.onsuccess?.();} catch (error) {r.error = error; r.onerror?.(); tx.abort();}
      pending--; complete();
    }); if (active) job(); else jobs.push(job); return r;};
    const store = {
      get: key => request(() => structuredClone(local.get(key))),
      getAll: (_query, count) => request(() => structuredClone([...local.values()].slice(0, count))),
      put: value => request(() => {if (fixture.quota) throw Error('QuotaExceededError'); local.set(value.key, structuredClone(value)); return value.key;}),
      delete: key => request(() => local.delete(key)),
    };
    waiting.push(() => {if (finished) {running = false; schedule(); return;} active = true; local = new Map(records); for (const job of jobs) job(); complete();});
    schedule(); return tx;
  }};
  fixture.factory = {open() {const r = {}; fixture.opening = r; if (fixture.blocked) return r;
    setImmediate(() => {r.result = db; if (!exists) r.onupgradeneeded?.(); r.onsuccess?.();}); return r;}};
  return fixture;
};
