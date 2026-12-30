import assert from 'node:assert/strict';
import {Counts,source,final} from './final_counter.mjs';

const wire = name => Buffer.from('GET /offer HTTP/1.1\r\nHost: '+name+'\r\nConnection: close\r\n\r\n');
function exact(counts,name) {
  const request = counts.start(name);
  const bytes = wire(name);
  for (let i=0;i<bytes.length;i++) {
    assert.equal(request.data(bytes.subarray(i,i+1)),i===bytes.length-1);
  }
  request.close();
  assert.throws(()=>request.close());
}
function ready() {
  const counts = new Counts();
  exact(counts,final);
  assert.equal(counts.baseline(),'FINAL_CONTROL tcp=1 tls=1 final_get=1');
  return counts;
}
for (const name of [source,final]) {
  const counts = ready();
  assert.throws(()=>counts.baseline());
  assert.throws(()=>counts.finish());
  exact(counts,name);
  assert.throws(()=>counts.start(name));
  assert.equal(counts.finish(),name===final ?
    'FINAL_COUNT baseline=1 total=2 source_get=0 final_get=1' :
    'FINAL_COUNT baseline=1 total=1 source_get=1 final_get=0');
  assert.throws(()=>counts.finish());
  const partial = ready().start(name);
  partial.data(wire(name).subarray(0,-1));
  assert.throws(()=>partial.close());
  for (const invalid of [wire(name===source?final:source),Buffer.concat([wire(name),wire(name)]),
         Buffer.from(wire(name).toString().replace('/offer','/extra')),
         Buffer.from(wire(name).toString().replace('GET','PUT'))]) {
    const bad = ready().start(name);
    assert.throws(()=>bad.data(invalid));
  }
  const extra = ready().start(name);
  extra.data(wire(name));
  assert.throws(()=>extra.data(Buffer.from('G')));
}
const wrong = new Counts();
assert.throws(()=>wrong.baseline());
exact(wrong,source);
assert.throws(()=>wrong.baseline());
assert.throws(()=>ready().start('unknown'));
