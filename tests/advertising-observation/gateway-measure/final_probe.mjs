// Before the work window. Fixed port and numeric loopback only, no DNS.
import {connect} from 'node:tls';
import {X509Certificate} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';

const fail = () => process.exit(63);
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
const timer = setTimeout(fail,8000);
if (process.argv.length!==2 || process.getuid()!==12012 || process.getgid()!==12012 ||
    readdirSync('/sys/class/net').join(',')!=='lo') fail();
const ca = readFileSync('/tmp/fixture-ca.pem');
const cert = new X509Certificate(ca);
const servername = 'other.example.com';
const expected = Buffer.from('HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\n'+
  'Content-Length: 59\r\nConnection: close\r\n\r\n'+
  '<!doctype html><html><body><p>Local offer</p></body></html>');
const client = connect({host:'127.0.0.1',port:18443,localAddress:'127.0.0.1',localPort:19473,
  family:4,servername,ca,minVersion:'TLSv1.2',rejectUnauthorized:true});
let sent = false, offset = 0, eof = false;
client.on('error',fail);
client.on('secureConnect',()=>{
  if (!client.authorized || sent || !cert.raw.equals(client.getPeerCertificate().raw)) fail();
  sent = true;
  client.write('GET /offer HTTP/1.1\r\nHost: other.example.com\r\nConnection: close\r\n\r\n');
});
client.on('data',chunk=>{
  if (!sent || eof || !chunk.equals(expected.subarray(offset,offset+chunk.length))) fail();
  offset += chunk.length;
});
client.once('end',()=>{
  if (!sent || offset!==expected.length) fail();
  eof = true;
});
client.once('close',error=>{
  if (error || !eof) fail();
  clearTimeout(timer);
  process.stdout.write('FINAL_PROBE verified=1 body=59\n');
});
