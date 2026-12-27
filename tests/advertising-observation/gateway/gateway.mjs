// The trusted test broker owns the issuer, the temporary origin and nothing
// resembling a public endpoint. The disposable gateway gets no DB client.
import {fork} from 'node:child_process';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {prepareAnalyzer} from './analyzer.mjs';
import {compileFirewall} from './firewall.mjs';
import {singleConnection} from './connection.mjs';
import {observeTransition} from './redirectIssuer.mjs';
import {startOrigin} from './origin.mjs';

const {loader} = createRequire(import.meta.url)('../../helpers/jobs-public-loader.cjs');
const load = loader();
const {adDraftUuid} = load('src/entities/advertising-draft/model/protocol.ts');
const bindingKeys = ['reviewId','reviewVersion','draftRevision','checkId'];
const reasons = new Set([
  'manual_review_required','active_content','html_redirect','invalid_html',
  'redirect_checks_required','origin_changed','redirect_loop','invalid_location','unsupported_response',
  'response_rejected','reservation_required','authority_changed','address_unavailable','interrupted','observation_failed',
]);
const failure = reason => ({reason,redirectCount:0,publishable:false,canNavigate:false});
function resultOf(message,continuation) {
  if (!reasons.has(message?.reason)) return null;
  const record = failure(message.reason);
  if (continuation && !['reservation_required','interrupted','observation_failed'].includes(record.reason))
    record.redirectCount = 1;
  if (record.reason === 'redirect_checks_required') record.redirectCount++;
  return JSON.stringify(message) === JSON.stringify(record) ? record : null;
}

export function launch(config, binding, transport, signal, capture, isolated) {
  if (signal.aborted) return Promise.resolve(failure('interrupted'));
  if (!binding || Object.keys(binding).length !== bindingKeys.length ||
    !bindingKeys.every(key => Object.hasOwn(binding,key) && adDraftUuid(binding[key])))
    return Promise.resolve(failure('reservation_required'));
  const snapshot = Object.fromEntries(bindingKeys.map(key => [key,binding[key]]));
  if (config.witness) {
    const {saved,lookup} = config.witness.parent;
    if (snapshot.reviewId !== saved.reviewId || snapshot.reviewVersion !== saved.reviewVersion
      || snapshot.draftRevision !== saved.draftRevision || snapshot.checkId !== lookup.check?.id)
      return Promise.resolve(failure('reservation_required'));
  }
  const child = fork(join(import.meta.dirname, 'process.mjs'), [], {
    cwd:config.directory, env:{LANG:'C',TZ:'UTC'},
    execArgv:['--jitless','--single-threaded','--min-semi-space-size=16','--max-semi-space-size=16'],
    stdio:['ignore','ignore','ignore','ipc'], serialization:'json',
  });
  return new Promise(resolve => {
    const control = new AbortController();
    const deadline = performance.now() + 10_000;
    const permit = singleConnection(config.port,snapshot,transport,control.signal,config.witness,isolated?.dial);
    let done = false, busy = false, locked = false, claimed = false, answer;
    function stop() {
      if (done) return;
      done = true;
      control.abort();
      child.kill('SIGKILL');
    }
    const timer = setTimeout(stop, 10_000);
    const send = (value,socket) => {
      if (!done && child.connected) {
        try {
          child.send(value,socket,{keepOpen:false}, error => {
            if (error) {socket?.destroy();stop();}
          });
          return;
        } catch { /* No retry, even if handle delivery is uncertain. */ }
      }
      socket?.destroy();
      stop();
    };
    signal.addEventListener('abort',stop,{once:true});
    child.once('error',stop);
    child.once('close',(code, killed) => {
      clearTimeout(timer);
      signal.removeEventListener('abort',stop);
      control.abort();
      const ok = !done && !busy && !killed && code === 0 && performance.now()<deadline;
      done = true;
      resolve(ok && answer ? answer : failure(signal.aborted ? 'interrupted' : 'observation_failed'));
    });
    child.on('message', async (message,handle) => {
      if (handle) {handle.destroy?.();return stop();}
      if (busy || done || answer || performance.now()>=deadline) return stop();
      if (!locked) {
        if (message !== 'locked') return stop();
        locked = true;
        return;
      }
      // No target, reservation ID, query text or retry count from the process.
      if (message !== 'take' && message !== 'read') {
        answer = resultOf(message,config.witness);
        if (!answer || (!claimed && answer.reason !== 'observation_failed')) stop();
        return;
      }
      busy = true;
      claimed = true;
      try {
        const {plan,socket} = await permit(message);
        if (done || performance.now()>=deadline) {socket?.destroy();return stop();}
        if (socket && capture) {
          try {capture(socket,plan);} catch {socket.destroy();return stop();}
        }
        send(plan,socket);
      } catch {stop();}
      finally {busy = false;}
    });
    // The isolated broker must be locked before any job data leaves it.
    if (isolated) {
      Promise.resolve().then(() => isolated.lock(child)).then(ok => {
        if (ok !== true || signal.aborted) return stop();
        send({...config, binding:snapshot});
      }).catch(stop);
    } else send({...config, binding:snapshot});
  });
}

// Keep the renewal writer inside the trusted broker. Neither the issuer's
// public methods nor the child can submit a replacement witness.
const renewals = new WeakMap();
export function registerRenewal(issuer,create) {
  if (renewals.has(issuer)) throw Error('renewal_already_registered');
  renewals.set(issuer,create);
  return issuer;
}

async function renew(config,origin,command,issuer,signal) {
  let release,witness;
  try {
    if (signal.aborted || !renewals.has(issuer)) return false;
    const attempt = renewals.get(issuer)(command,signal);
    const capture = (socket,parent) => {
      if (release) throw Error('duplicate_witness');
      release = origin.watch(socket,observed => {
        witness = Object.freeze({parent,...observed});
      });
    };
    // Always use the direct-only path. No continuation, target provider
    // or target socket is available even when both observers agree.
    const first = await launch(config,attempt.binding,attempt,signal,capture);
    if (signal.aborted || first.reason!=='redirect_checks_required' || !witness) return false;
    return await attempt.save(witness)===true;
  } catch {return false;}
  finally {release?.();}
}

export async function openFixtureGateway() {
  const build = prepareAnalyzer();
  let origin;
  try {compileFirewall(build.directory);origin = await startOrigin();} catch (error) {build.remove(); throw error;}
  const config = {directory:build.directory, port:origin.port, cert:origin.cert.toString('ascii')};
  const lifetime = new AbortController();
  const running = new Set();
  return {
    serve:origin.serve, received:origin.received,
    get connections() {return origin.connections;},
    observe(binding,transport,signal) {
      const current = signal ? AbortSignal.any([signal,lifetime.signal]) : lifetime.signal;
      const task = launch(config,binding,transport,current);
      running.add(task);
      return task.finally(() => running.delete(task));
    },
    observeRedirect(binding,transport,checks,signal) {
      const current = signal ? AbortSignal.any([signal,lifetime.signal]) : lifetime.signal;
      const task = observeTransition(launch,origin,config,binding,transport,checks,current);
      running.add(task);
      return task.finally(() => running.delete(task));
    },
    renewRedirect(command,issuer,signal) {
      const current = signal ? AbortSignal.any([signal,lifetime.signal]) : lifetime.signal;
      const task = renew(config,origin,command,issuer,current);
      running.add(task);
      return task.finally(() => running.delete(task));
    },
    async close() {
      lifetime.abort();
      await Promise.allSettled([...running]);
      try {await origin.close();} finally {build.remove();}
    },
  };
}
