'use strict';
// Staged as worker.cjs. Preload only the static page inspector and its
// dependencies. A single binary stream ends with EOF, with no job metadata.
const fs = module.require('node:fs');
const {assessLandingPage, MAX_LANDING_BYTES} = module.require('./src/server/advertising-destination/landing.js');

if (process.argv.length !== 2 || !process.permission || process.env.LANG !== 'C' || process.env.TZ !== 'UTC'
    || Object.keys(process.env).sort().join(',') !== 'LANG,TZ'
    || process.permission.has('fs.read', '/') || process.permission.has('fs.write')
    || process.permission.has('child') || process.permission.has('worker')) process.exit(72);

const finish = module.require('./lockdown.node');
if (typeof finish !== 'function') process.exit(72);

function once() {
  // A file inside the Node allowlist must now be blocked by the OS.
  try {fs.openSync(__filename, 'r'); return;} catch (error) {
    if (error.code !== 'EPERM') return;
  }
  const buffer = Buffer.alloc(MAX_LANDING_BYTES + 1);
  try {
    if (fs.writeSync(1, 'ready\n') !== 6) return;
    let size = 0;
    while (size < buffer.length) {
      const n = fs.readSync(0, buffer, size, buffer.length - size);
      if (n) {
        size += n;
        continue;
      }
      if (size) fs.writeSync(1, assessLandingPage(buffer.subarray(0, size))+'\n');
      return;
    }
  } finally {buffer.fill(0);}
}

try {once();} finally {finish();}
