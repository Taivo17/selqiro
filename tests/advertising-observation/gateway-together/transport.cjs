'use strict';
// A lock prohibits opening a second connection. Feed TLS only the single
// validated, already connected descriptor. No DNS, Agent, URL or retry path.
const fs=require('node:fs');
const {Duplex}=require('node:stream');
const tls=require('node:tls');
const {X509Certificate}=require('node:crypto');
const host='shop.example.com';
const expected='<!doctype html><html><body><p>Local offer</p></body></html>';
const request='GET /offer HTTP/1.1\r\nHost: '+host+'\r\nConnection: close\r\n\r\n';
const stop=()=>process.exit(76);

module.exports=function prepare(ca) {
  const certificate=new X509Certificate(ca);
  if (certificate.checkHost(host)!==host || ca.includes('PRIVATE KEY')) stop();
  const secureContext=tls.createSecureContext({ca,minVersion:'TLSv1.2'});
  return (fd,midpoint)=>new Promise(resolve=>{
    let written=false,checked=false,ended=false,closed=false;
    let bytes=Buffer.alloc(0);
    const wire=new Duplex({
      read(){},
      write(data,_,callback) {
        try {
          if(closed || fs.writeSync(fd,data)!==data.length) return stop();
          callback();
        } catch {stop();}
      }
    });
    wire.once('error',stop);
    const client=tls.connect({socket:wire,secureContext,servername:host,rejectUnauthorized:true});
    client.once('error',stop);
    client.once('secureConnect',()=>{
      if (!client.authorized || written || !certificate.raw.equals(client.getPeerCertificate().raw)) stop();
      written=true;
      client.write(request,err=>{
        if(err || checked) stop();
        midpoint();
        checked=true;
      });
    });
    client.on('data',data=>{
      if(!checked || ended || bytes.length+data.length>2048) stop();
      bytes=Buffer.concat([bytes,data]);
    });
    client.once('end',()=>{
      if(!checked || ended) stop();
      ended=true;
      const i=bytes.indexOf('\r\n\r\n');
      if(i<0) stop();
      const [status,...headers]=bytes.subarray(0,i).toString('ascii').split('\r\n');
      const body=bytes.subarray(i+4);
      const allowed=['connection: close','content-length: '+body.length,'content-type: text/html; charset=utf-8'];
      if(status!=='HTTP/1.1 200 OK' || headers.map(h=>h.toLowerCase()).sort().join('\n')!==allowed.join('\n')
        || !body.equals(Buffer.from(expected))) stop();
      client.destroy();
      closed=true;
      fs.closeSync(fd);
      resolve(body);
    });
    function pump() {
      if(ended) return;
      const data=Buffer.alloc(4096);
      let n;
      try { n=fs.readSync(fd,data); }
      catch(e) { if(e.code==='EAGAIN') { setTimeout(pump,5); return; } return stop(); }
      if(n===0) { wire.push(null); return; }
      wire.push(data.subarray(0,n));
      setImmediate(pump);
    }
    setImmediate(pump);
  });
};
