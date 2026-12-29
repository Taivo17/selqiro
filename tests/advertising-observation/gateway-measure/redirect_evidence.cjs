'use strict';
// A test-only witness inside the existing transport's rejection branch.
// It cannot turn a non-200 response into a page or request a new connection.
function receipt(bytes, expectedBody, cases, assess) {
  const end = bytes.indexOf('\r\n\r\n');
  if (end < 0 || !bytes.subarray(end + 4).equals(expectedBody)) return null;
  const [status, ...headers] = bytes.subarray(0, end).toString('latin1').split('\r\n');
  const match = /^HTTP\/1\.1 (30[12378]) Redirect$/.exec(status);
  if (!match || headers.length !== 4) return null;
  const locations = headers.filter(h => h.startsWith('Location: '));
  if (locations.length !== 1) return null;
  const location = locations[0].slice(10);
  const rest = headers.filter(h => h !== locations[0]).map(h => h.toLowerCase()).sort();
  if (rest.join('\n') !== 'connection: close\ncontent-length: 59\ncontent-type: text/html; charset=utf-8')
    return null;
  const code = Number(match[1]);
  const found = Object.entries(cases).filter(([, [n, url]]) => n === code && url === location);
  if (found.length !== 1) return null;
  // Pass the actual status and Location, never the controller's expected answer.
  const decision = assess(code, location);
  if (!decision || decision.publishable !== false || decision.canNavigate !== false ||
      !['origin_changed', 'invalid_location', 'redirect_loop', 'trace_required'].includes(decision.reason) ||
      decision.redirectCount !== (decision.reason === 'trace_required' ? 1 : 0)) return null;
  return Buffer.from('REDIRECT_REJECT case=' + found[0][0] + ' status=' + code +
    ' reason=' + decision.reason + ' publishable=0 can_navigate=0\n');
}

// The HTTPS server also checks the decrypted stream independently of the
// request event count. Even trailing bytes on the first connection are a failure.
function oneRequest(socket, fail) {
  const expected = Buffer.from('GET /offer HTTP/1.1\r\nHost: shop.example.com\r\nConnection: close\r\n\r\n');
  let length = 0;
  socket.on('data', chunk => {
    if (!Buffer.isBuffer(chunk) || !chunk.equals(expected.subarray(length, length + chunk.length)))
      return fail();
    length += chunk.length;
  });
  return () => length === expected.length;
}

module.exports = {receipt, oneRequest};
