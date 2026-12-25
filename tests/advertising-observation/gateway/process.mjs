// One credential-free test gateway process per job, separate from both
// the SQL test issuer and the sandboxed HTML analyzer. No listener or URL API.
import {createRequire} from 'node:module';
import {once} from 'node:events';
import https from 'node:https';
import {mock} from 'node:test';
import {installFirewall} from './firewall.mjs';
import {approvedSocket} from './localTLS.mjs';
import {startAnalyzer} from './analyzer.mjs';

const {loader} = createRequire(import.meta.url)('../../helpers/jobs-public-loader.cjs');
const base = 'src/server/advertising-destination/';
const address = '127.0.0.1';
const host = 'shop.example.com';
const pin = Object.freeze({address, family:4});
const failure = {reason:'observation_failed',redirectCount:0,publishable:false,canNavigate:false};

function localGateway({port,cert,witness}) {
  const request = https.request;
  const channel = approvedSocket(port,cert);
  const {forbidden} = channel;
  let spent = false;
  // This replacement is confined to this single test process. Reject all
  // other targets before attempting a connection. Never resolve a name.
  mock.method(https, 'request', options => {
    if (spent) return forbidden();
    spent = true;
    if (options.hostname !== address || options.family !== 4 || options.port !== 443 ||
        options.protocol !== 'https:' || options.servername !== host || options.headers?.Host !== host ||
        options.path !== (witness ? '/final' : '/offer') || options.method !== 'GET' || options.socketPath !== undefined ||
        options.agent !== false || options.rejectUnauthorized !== true || options.insecureHTTPParser !== false)
      return forbidden();
    return request({...options, hostname:address, port, agent:channel.agent, lookup:forbidden});
  });
  const load = loader({[base+'network.ts']:{
    resolvePublicAddress:async (name,signal) => !signal.aborted && name === host ? pin : null,
    selectPublicAddress:records => records.length === 1 && records[0] === pin ? pin : null,
  }});
  const {createDirectGateway,createRedirectGateway} = load(base+'observe.ts');
  return {createGateway:witness ? createRedirectGateway : createDirectGateway, channel};
}

async function ask(command,accept) {
  const pending = once(process,'message');
  process.send(command);
  const [plan,handle] = await pending;
  if (handle && (!accept || !plan)) {
    handle.destroy?.();
    throw Error('unexpected_socket');
  }
  if (plan && accept) accept(handle);
  return plan;
}

async function operate(config) {
  const {createGateway,channel} = localGateway(config);
  const control = new AbortController();
  process.once('disconnect', () => control.abort());
  const worker = await startAnalyzer(config.directory, control.signal);
  if (!worker) return failure;
  try {
    if (installFirewall(config.directory,worker.pid) !== true) return failure;
    process.send('locked');
    let reads = 0;
    const run = createGateway(config.witness ?? config.binding, {
      take:() => ask('take'),
      read:() => ask('read', ++reads === 2 ? channel.accept : undefined),
    }, worker.assess);
    const result = await run(control.signal);
    return channel.violated() ? failure : result;
  } finally {channel.close();await worker.close();}
}

if (!process.connected || Object.keys(process.env).sort().join(',') !== 'LANG,TZ') process.exit(1);
process.once('message', async config => {
  let answer;
  try {answer = await operate(config);} catch {answer = failure;}
  if (process.connected) process.send(answer, error => process.exit(error ? 1 : 0));
});
