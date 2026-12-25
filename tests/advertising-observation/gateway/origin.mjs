// A synthetic HTTPS origin, bound only to IPv4 loopback on a fresh port.
// All possible responses are fixed here. No URL, file or key is supplied by a caller.
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:https';
import {join} from 'node:path';

function identity() {
  const dir = mkdtempSync('/tmp/selqiro-origin-');
  try {
    writeFileSync(join(dir,'local.cnf'), [
      '[req]', 'distinguished_name=subject', 'x509_extensions=ext', 'prompt=no',
      '[subject]', 'CN=shop.example.com', '[ext]', 'subjectAltName=DNS:shop.example.com',
      'basicConstraints=critical,CA:FALSE', 'extendedKeyUsage=serverAuth', '',
    ].join('\n'), {mode:0o600});
    execFileSync('/usr/bin/openssl', [
      'req','-new','-x509','-nodes','-days','1','-sha256','-newkey','rsa:2048',
      '-config','local.cnf','-keyout','key.pem','-out','cert.pem',
    ], {cwd:dir, env:{HOME:dir, PATH:'/usr/bin:/bin'}, stdio:'ignore', timeout:15000});
    return {cert:readFileSync(join(dir,'cert.pem')), key:readFileSync(join(dir,'key.pem'))};
  } finally {rmSync(dir,{recursive:true,force:true});}
}

const type = 'text/html; charset=UTF-8';
const html = text => '<html>'+text+'</html>';
const page = body => res => {
  res.writeHead(200, {'Content-Type':type, 'Content-Length':Buffer.byteLength(body)});
  res.end(body);
};
const redirect = location => res => {
  res.setHeader('Location',location);
  res.writeHead(302,{'Content-Length':0,'Set-Cookie':'synthetic=1; Secure'});
  res.end();
};
const limit = 128 * 1024;
const sized = bytes => html('x'.repeat(bytes - html('').length));
// Two valid chunked responses differing by one byte of framing. The
// analyzer should see identical HTML if and only if the framing fits.
const framed = size => {
  const prefix = ['HTTP/1.1 200 OK','Connection: close','Content-Type: '+type,
    'Transfer-Encoding: chunked','','6','<html>',''].join('\r\n');
  const suffix = '7\r\n</html>\r\n0\r\n\r\n';
  const chunk = count => '1;pad='+'x'.repeat(count)+'\r\nx\r\n';
  const start = prefix + chunk(80).repeat(1798);
  const padding = size - start.length - suffix.length - chunk(0).length;
  const response = start + chunk(padding) + suffix;
  if (Buffer.byteLength(response) !== size) throw Error('incorrect_synthetic_size');
  return res => res.socket.end(response);
};
const cases = new Map([
  ['plain',page(html('<body>Näidis</body>'))],
  ['active',page(html('<body><script>void 0</script></body>'))],
  ['meta',page(html('<head><meta http-equiv="refresh" content="0;url=/final"></head>'))],
  ['sameOrigin',redirect('/final')],
  ['otherPath',redirect('/another')],
  ['query',redirect('/final?campaign=summer')],
  ['sensitive',redirect('/final?token=synthetic')],
  ['third',redirect('/third')],
  ['back',redirect('/offer')],
  ['crossOrigin',redirect('https://other.example.com/next')],
  ['loop',redirect('/offer#again')],
  ['exact',page(sized(limit))],
  ['large',page(sized(limit+1))],
  ['chunkedLarge', res => {
    res.writeHead(200,{'Content-Type':type,'Transfer-Encoding':'chunked'});
    const body = sized(limit+1);
    res.write(body.slice(0,limit));
    res.end(body.slice(limit));
  }],
  ['framedExact',framed(160 * 1024)],
  ['framedOver',framed(160 * 1024 + 1)],
  ['tooManyBytes', res => {
    // Valid chunked HTML with a small decoded body but >160 KiB of framing.
    const extra = '1;pad='+'x'.repeat(84)+'\r\nx\r\n';
    res.socket.end([
      'HTTP/1.1 200 OK', 'Connection: close', 'Content-Type: '+type,
      'Transfer-Encoding: chunked', '', '6', '<html>',
      extra.repeat(2048)+'7', '</html>', '0', '', '',
    ].join('\r\n'));
  }],
  ['bigHeader', res => {
    res.setHeader('X-Extra','x'.repeat(16385));
    page(html('test'))(res);
  }],
  ['ambiguous', res => {
    res.socket.end('HTTP/1.1 302 Found\r\nConnection: close\r\nLocation: /first\r\nLocation: /second\r\nContent-Length: 0\r\n\r\n');
  }],
  ['cut', res => {
    res.socket.end('HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Type: '+type+'\r\nContent-Length: 100\r\n\r\n<html>');
  }],
  ['stall', res => {
    res.writeHead(200,{'Content-Type':type,'Content-Length':100});
    res.write('<html>');
  }],
]);

export async function startOrigin() {
  const {key,cert} = identity();
  let selected = cases.get('plain'), final = cases.get('plain');
  // Local-only independent witness. Match the exact client TCP port while
  // both peers are connected. Never infer a redirect from a worker message.
  const watchers = new Map();
  function watch(socket,notify) {
    const port = socket.localPort;
    if (!port || watchers.has(port)) throw Error('invalid_origin_witness');
    watchers.set(port,notify);
    return () => {if (watchers.get(port) === notify) watchers.delete(port);};
  }
  const received = [], sockets = new Set();
  let connections = 0;
  const server = createServer({cert,key,minVersion:'TLSv1.2'}, (req,res) => {
    received.push({method:req.method,url:req.url,headers:req.headers,sni:req.socket.servername});
    if (req.method !== 'GET') return res.writeHead(405).end();
    if (req.url === '/final') return final(res);
    if (req.url !== '/offer') return res.writeHead(404).end();
    const port = req.socket.remotePort;
    const notify = watchers.get(port);
    if (notify) {
      watchers.delete(port);
      res.once('finish', () => {
        const location = res.getHeader('Location');
        if (typeof location === 'string') notify({observedAt:Date.now(),status:res.statusCode,location});
      });
    }
    selected(res);
  });
  server.on('connection', socket => {
    connections++;
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
  });
  let closing;
  function close() {
    closing ??= new Promise(resolve => {
      server.close(() => resolve());
      for (const socket of sockets) socket.destroy();
      key.fill(0);
    });
    return closing;
  }
  try {
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    return {
      port:server.address().port, cert, received, close,
      get connections() {return connections;},
      watch,
      serve(name,landing = 'plain') {
        if (!cases.has(name) || !cases.has(landing)) throw new Error('unknown_origin_fixture');
        selected = cases.get(name);
        final = cases.get(landing);
      },
    };
  } catch (error) {
    await close();
    throw error;
  }
}
