// One credential-free test gateway process per job, separate from both
// the SQL test issuer and the sandboxed HTML analyzer. No listener or URL API.
import {createRequire} from 'node:module';
import {once} from 'node:events';
import https from 'node:https';
import {mock} from 'node:test';
import {startAnalyzer} from './analyzer.mjs';

const {loader} = createRequire(import.meta.url)('../../helpers/jobs-public-loader.cjs');
const base = 'src/server/advertising-destination/';
const address = '127.0.0.1';
const host = 'shop.example.com';
const pin = Object.freeze({address, family:4});
const failure = {reason:'observation_failed',redirectCount:0,publishable:false,canNavigate:false};

function localGateway({port,cert}) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || typeof cert !== 'string') throw Error();
  const request = https.request;
  let spent = false, violation = false;
  const forbidden = () => {violation = true; throw Error('outside_fixture');};
  // This replacement is confined to this single test process. Reject all
  // other targets before attempting a connection. Never resolve a name.
  mock.method(https, 'request', options => {
    if (spent) return forbidden();
    spent = true;
    if (options.hostname !== address || options.family !== 4 || options.port !== 443 ||
        options.protocol !== 'https:' || options.servername !== host || options.headers?.Host !== host ||
        options.path !== '/offer' || options.method !== 'GET' || options.socketPath !== undefined ||
        options.agent !== false || options.rejectUnauthorized !== true || options.insecureHTTPParser !== false)
      return forbidden();
    return request({...options, hostname:address, port, ca:cert, lookup:forbidden});
  });
  const load = loader({[base+'network.ts']:{
    resolvePublicAddress:async (name,signal) => !signal.aborted && name === host ? pin : null,
    selectPublicAddress:records => records.length === 1 && records[0] === pin ? pin : null,
  }});
  return {createGateway:load(base+'observe.ts').createDirectGateway, violated:() => violation};
}

async function ask(command) {
  const pending = once(process,'message');
  process.send(command);
  return (await pending)[0];
}

async function operate(config) {
  const {createGateway,violated} = localGateway(config);
  const control = new AbortController();
  process.once('disconnect', () => control.abort());
  const worker = await startAnalyzer(config.directory, control.signal);
  if (!worker) return failure;
  try {
    const run = createGateway(config.binding, {
      take:() => ask('take'),
      read:() => ask('read'),
    }, worker.assess);
    const result = await run(control.signal);
    return violated() ? failure : result;
  } finally {await worker.close();}
}

if (!process.connected || Object.keys(process.env).sort().join(',') !== 'LANG,TZ') process.exit(1);
process.once('message', async config => {
  let answer;
  try {answer = await operate(config);} catch {answer = failure;}
  if (process.connected) process.send(answer, error => process.exit(error ? 1 : 0));
});
