// UID 1000 only, disposable PostgreSQL 17. Keep connection and recovery
// records, suppress SQL text, parameter values and client error messages.
import fs from 'node:fs';

const owner = '/tmp/db-owner';
export const finalTarget = 'https://other.example.com/offer';
export const independent = 'https://shop.example.com/independent';
export const creative = Object.freeze({
  advertiserName:'QiroLogSeller7', headline:'QiroLogTitle7', description:'QiroLogCopy7'
});
const settings = {
  log_min_messages:'log', log_min_error_statement:'panic', log_error_verbosity:'terse',
  logging_collector:'off', log_destination:'stderr', log_statement:'none', log_duration:'off',
  log_min_duration_statement:'-1', log_min_duration_sample:'-1', log_transaction_sample_rate:'0',
  log_parameter_max_length:'0', log_parameter_max_length_on_error:'0'
};
export const pgPrivacy = Object.entries(settings).map(([k,v])=>' -c '+k+'='+v).join('');
const required = {...settings,log_connections:'on',log_line_prefix:'fixture-'};
const user = n=>'90000000-0000-4000-8000-'+String(n).padStart(12,'0');
const probes = ['https://shop.example.com/offer', ...Object.values(creative), user(1)];

function requireClean(ok) {
  if (!ok) throw new Error('PRIVATE_LOG_STOP');
}

export async function probeLog(client, target=probes[0]) {
  try {
    requireClean(client.host===owner && client.user==='fixture' && process.getuid()===1000);
    requireClean(target===probes[0] || target===finalTarget);
    const {rows} = await client.query(
      'SELECT name,setting FROM pg_catalog.pg_settings WHERE name=ANY($1::text[])',
      [Object.keys(required)]);
    const found = new Map(rows.map(r=>[r.name,r.setting]));
    requireClean(rows.length===Object.keys(required).length &&
      Object.entries(required).every(([k,v])=>found.get(k)===v));
    // Outside transactions. Each marker reaches the actual server and is
    // present in the client error. Neither the error nor its detail is logged.
    for (const value of [target,...probes.slice(1)]) {
      let seen = false;
      try {
        await client.query('SELECT $1::integer',[value]);
      } catch (e) {
        seen = e?.code==='22P02' && typeof e.message==='string' && e.message.includes(value);
      }
      requireClean(seen);
    }
    return true;
  } catch {
    throw new Error('PRIVATE_PROBE_STOP');
  }
}

// Include complete markers as hex and Base64, and interior Base64 blocks
// for values embedded at any of the three byte offsets in a larger string.
const markers = [...probes,finalTarget,independent,'shop.example.com','other.example.com','Local offer',
  ...[1,2,3,101,102,103].map(user).flatMap(id=>[id,id.replaceAll('-','')])];
const encoded = new Set(markers.flatMap(s=>{
  const data = Buffer.from(s);
  return [data.toString('hex'), ...[0,1,2].map(n=>
    data.subarray(n,n+3*Math.floor((data.length-n)/3)).toString('base64'))];
}));
function checkContent(text) {
  let s = text;
  for (let i=0;i<4;i++) {
    const next = s.replace(/(?:%|\\x|\\u00)([0-9a-f]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)))
      .replace(/\\\//g,'/').replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>
        String.fromCharCode(/^x/i.test(n)?parseInt(n.slice(1),16):Number(n)));
    if (s===next) break;
    s = next;
  }
  requireClean(!/https?:|example\.com|\/(?:offer|changed|fixture|next|independent)\b|Local[ +]offer|QiroLog|destinationUrl/i.test(s));
  requireClean(!/[a-f0-9]{8}-?(?:[a-f0-9]{4}-?){3}[a-f0-9]{12}/i.test(s));
  requireClean(!/\b(?:STATEMENT|PARAMETERS|CONTEXT|DETAIL):/i.test(s));
  const lower = s.toLowerCase();
  for (const marker of encoded) requireClean(!lower.includes(marker.toLowerCase()));
}

export function scanLog(db,arrivals,restarted) {
  try {
    requireClean(db===owner && process.getuid()===1000 && process.getgid()===1000 &&
      Number.isInteger(arrivals) && arrivals>0 && arrivals<=14 && typeof restarted==='boolean');
    const dir = fs.lstatSync(db);
    requireClean(dir.isDirectory() && dir.uid===1000 && (dir.mode&0o777)===0o700);
    const fd = fs.openSync(db+'/server.log',fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
    let text;
    try {
      const file = fs.fstatSync(fd);
      requireClean(file.isFile() && file.uid===1000 && file.nlink===1 && (file.mode&0o777)===0o600 &&
        file.size>0 && file.size<=1024*1024);
      const data = fs.readFileSync(fd);
      requireClean(data.length===file.size && fs.fstatSync(fd).size===file.size);
      text = new TextDecoder('utf-8',{fatal:true}).decode(data);
    } finally { fs.closeSync(fd); }
    checkContent(text);
    requireClean(!text.includes('\0') && text.endsWith('\n'));
    const lines = text.slice(0,-1).split('\n');
    const count = re=>lines.filter(s=>re.test(s)).length;
    requireClean(count(/^fixture-LOG:\s+connection received: host=/)===arrivals &&
      count(/^fixture-LOG:\s+database system is ready to accept connections$/)===1+Number(restarted) &&
      count(/^fixture-LOG:\s+received immediate shutdown request$/)===Number(restarted) &&
      count(/^fixture-LOG:\s+redo starts at /)===Number(restarted) &&
      count(/^fixture-LOG:\s+redo done at /)===Number(restarted) &&
      count(/^fixture-LOG:\s+received fast shutdown request$/)===1 &&
      /^fixture-LOG:\s+database system is shut down$/.test(lines.at(-1)));
    return true;
  } catch {
    throw new Error('PRIVATE_LOG_STOP');
  }
}
