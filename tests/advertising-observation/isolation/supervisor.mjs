import {spawn} from 'node:child_process';
import {join} from 'node:path';

const ready = Buffer.from('ready\n');
const maxBytes = ready.length + 256;
const trace = ['take','read','dns','read','https','read'];
const allowed = new Map([
  ['manual_review_required',[6]], ['active_content',[6]], ['html_redirect',[6]], ['invalid_html',[6]],
  ['redirect_checks_required',[6]], ['origin_changed',[6]], ['redirect_loop',[6]],
  ['reservation_required',[1]], ['authority_changed',[4,6]], ['interrupted',[3]],
]);

// Parse as untrusted bytes. Re-encoding from the closed vocabulary rejects
// extra fields, duplicate keys, partial replies and accidental raw traces.
export function decode(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length > 256) return null;
  try {
    const {result:{reason}, steps} = JSON.parse(bytes.toString('utf8'));
    if (!Array.isArray(steps) || !allowed.get(reason)?.includes(steps.length)) return null;
    const record = {
      result:{reason, redirectCount:reason === 'redirect_checks_required' ? 1 : 0, publishable:false, canNavigate:false},
      steps:trace.slice(0, steps.length),
    };
    return Buffer.from(JSON.stringify(record)+'\n').equals(bytes) ? record : null;
  } catch {return null;}
}

export function spawnOffline(directory) {
  return spawn(process.execPath, [
    '--permission', '--allow-addons', '--allow-fs-read='+directory,
    '--no-warnings', '--disable-proto=throw', '--disallow-code-generation-from-strings',
    // Fixed tiny jobs. Reserve young-generation space up front so collection
    // need not schedule background tasks using forbidden runtime channels.
    '--jitless', '--single-threaded', '--min-semi-space-size=16', '--max-semi-space-size=16',
    '--max-old-space-size=48', join(directory,'worker.cjs'),
  ], {
    cwd:directory, env:{LANG:'C',TZ:'UTC'}, stdio:['pipe','pipe','ignore'], shell:false,
  });
}

// Internal harness only. A separate supervisor enforces the deadline even
// during native initialization, synchronous reads or a blocked event loop.
// Never forward stderr, environment, handles or errors from the child.
export function run(directory, bytes, timeout = 4000) {
  if (!Buffer.isBuffer(bytes) || bytes.length > 64 || !Number.isInteger(timeout) || timeout < 1 || timeout > 4000)
    throw new Error('invalid_test_input');
  const job = Buffer.from(bytes);
  const started = performance.now();
  const child = spawnOffline(directory);
  return new Promise(resolve => {
    let output = Buffer.alloc(0);
    let dispatched = false;
    let failure = null;
    const stop = reason => {
      failure ??= reason;
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    };
    const timer = setTimeout(() => stop('timeout'), timeout);
    child.once('error', () => stop('launch'));
    child.stdin.once('error', () => stop('channel'));
    child.stdout.once('error', () => stop('channel'));
    child.stdout.on('data', chunk => {
      if (failure) return;
      if (performance.now() - started >= timeout) return stop('timeout');
      if (output.length + chunk.length > maxBytes) return stop('overflow');
      output = Buffer.concat([output, chunk]);
      if (dispatched) return;
      if (output.length > ready.length || !ready.subarray(0, output.length).equals(output)) return stop('protocol');
      if (output.length === ready.length) {
        dispatched = true;
        child.stdin.end(job);
      }
    });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (performance.now() - started >= timeout) failure ??= 'timeout';
      if (code !== 0 || signal || !dispatched) failure ??= 'stopped';
      const record = failure ? null : decode(output.subarray(ready.length));
      resolve({dispatched, record, failure:record ? null : failure ?? 'protocol'});
    });
  });
}
