'use strict';
// Single-use offline process. All code and fixtures come from the trusted
// staged tree. There is no path that reads a job before successful lockdown.
const fs = module.require('node:fs');
const {createObserver, fixtures} = module.require('./tests/advertising-observation/isolation/observer.cjs');

if (process.argv.length !== 2 || !process.permission || process.env.LANG !== 'C' || process.env.TZ !== 'UTC'
    || Object.keys(process.env).sort().join(',') !== 'LANG,TZ'
    || process.permission.has('fs.read', '/') || process.permission.has('fs.write')
    || process.permission.has('child') || process.permission.has('worker')) process.exit(72);

const observe = createObserver();
const finish = module.require('./lockdown.node');
if (typeof finish !== 'function') process.exit(72);

function input() {
  const buffer = Buffer.alloc(33);
  let length = 0;
  while (length < buffer.length) {
    const bytes = fs.readSync(0, buffer, length, buffer.length - length);
    if (!bytes) return fixtures.find(name => buffer.subarray(0, length).equals(Buffer.from(name+'\n')));
    length += bytes;
  }
  return undefined;
}

async function once() {
  // A file in the Node read allowlist must now be inaccessible at OS level.
  try {fs.openSync(__filename, 'r'); return;} catch (error) {
    if (error.code !== 'EPERM') return;
  }
  if (fs.writeSync(1, 'ready\n') !== 6) return;
  const name = input();
  if (!name) return;
  const record = JSON.stringify(await observe(name))+'\n';
  if (Buffer.byteLength(record) <= 256) fs.writeSync(1, record);
}

// No raw errors on either channel. Only a complete reply plus clean exit
// is accepted by the parent. Its deadline applies even if JS never returns.
queueMicrotask(() => once().then(finish, finish));
