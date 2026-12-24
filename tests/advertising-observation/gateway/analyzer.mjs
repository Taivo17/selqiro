// Local gateway test adapter. No file names, URLs, credentials or control
// records accompany the HTML. The child has no way to request another page.
import {copyFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {prepare} from '../isolation/stage.mjs';
import {spawnOffline} from '../isolation/supervisor.mjs';

const {loader} = createRequire(import.meta.url)('../../helpers/jobs-public-loader.cjs');
const {MAX_LANDING_BYTES} = loader()('src/server/advertising-destination/landing.ts');
const ready = Buffer.from('ready\n');
const reasons = ['manual_review_required','active_content','html_redirect','invalid_html'];
const maxResult = Math.max(...reasons.map(reason => reason.length + 1));
const lifetime = 8_000;

export function prepareAnalyzer() {
  const build = prepare();
  try {
    copyFileSync(join(import.meta.dirname,'analyzer.cjs'), join(build.directory,'worker.cjs'));
    return build;
  } catch (error) {
    build.remove();
    throw error;
  }
}

export async function startAnalyzer(directory, signal) {
  if (!(signal instanceof AbortSignal) || signal.aborted) return null;
  const deadline = performance.now() + lifetime;
  let child;
  try {child = spawnOffline(directory);} catch {return null;}
  const startup = Promise.withResolvers();
  const outcome = Promise.withResolvers();
  let active = false;
  let sent = false;
  let stopped = false;
  let input;
  let task;
  let output = Buffer.alloc(0);

  function stop() {
    if (stopped) return;
    stopped = true;
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  }
  const expired = () => performance.now() >= deadline || signal.aborted || task?.aborted;
  const timer = setTimeout(stop, lifetime);
  signal.addEventListener('abort',stop,{once:true});
  child.once('error',stop);
  child.stdin.once('error',stop);
  child.stdout.once('error',stop);
  child.stdout.on('data', chunk => {
    if (stopped) return;
    if (expired() || output.length + chunk.length > (active ? maxResult : ready.length)) return stop();
    output = Buffer.concat([output, chunk]);
    if (active) {
      if (!sent) stop();
      return;
    }
    if (!ready.subarray(0, output.length).equals(output)) return stop();
    if (output.length === ready.length) {
      output = Buffer.alloc(0);
      active = true;
      startup.resolve(true);
    }
  });
  child.once('close', (code, killed) => {
    clearTimeout(timer);
    signal.removeEventListener('abort',stop);
    task?.removeEventListener('abort',stop);
    input?.fill(0);
    input = undefined;
    const valid = !stopped && !expired() && active && sent && code === 0 && !killed;
    stopped = true;
    startup.resolve(false);
    const reason = valid && reasons.find(word => output.equals(Buffer.from(word+'\n')));
    output.fill(0);
    outcome.resolve(reason || null);
  });

  async function close() {
    stop();
    await outcome.promise;
  }
  async function assess(bytes, current) {
    if (sent || stopped) return null;
    sent = true;
    try {
      if (!(bytes instanceof Uint8Array) || !bytes.byteLength || bytes.byteLength > MAX_LANDING_BYTES
          || !(current instanceof AbortSignal) || current.aborted || expired()) {
        await close();
        return null;
      }
      task = current;
      task.addEventListener('abort',stop,{once:true});
      input = Buffer.from(bytes);
      child.stdin.end(input);
    } catch {stop();}
    return outcome.promise;
  }

  if (!await startup.promise || stopped || expired()) {
    await close();
    return null;
  }
  return Object.freeze({assess, close, pid:child.pid});
}
