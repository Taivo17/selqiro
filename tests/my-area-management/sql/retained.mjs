import assert from 'node:assert/strict';
import {read, sha} from './fixture.mjs';

// Every relevant baseline body must equal its exact retained source from the
// accepted application commit. Synthetic fixture adapters cannot stand in for
// any changed reader or deletion/cleanup authority covered by the catalog.
export function verifyRetained(functions) {
  const manifest = JSON.parse(read('tests/my-area-management/sql/accepted-sources.json'));
  const result = [];
  for (const [file, hash] of Object.entries(manifest.sha256)) assert.equal(sha(read(file)), hash, file);
  for (const [name, file] of Object.entries(manifest.functions)) {
    const source = read(file);
    const qualified = name.split('.').map(part => '(?:' + part + '|"' + part + '")').join('\\s*\\.\\s*');
    const pattern = new RegExp('CREATE(?:\\s+OR\\s+REPLACE)?\\s+FUNCTION\\s+' + qualified + '\\s*\\(', 'gi');
    const starts = [...source.matchAll(pattern)];
    assert(starts.length > 0, 'exact retained declaration required: ' + name);
    // Some original release modules replace an earlier declaration in the same
    // file. The final declaration is the accepted executable state.
    const tail = source.slice(starts.at(-1).index);
    const delimiter = /\bAS\s+(\$[a-zA-Z_0-9]*\$)/i.exec(tail);
    assert(delimiter, 'dollar-delimited function required: ' + name);
    const start = delimiter.index + delimiter[0].length, end = tail.indexOf(delimiter[1], start);
    assert(end > start, 'complete retained body required: ' + name);
    const bodyHash = sha(tail.slice(start, end));
    const actual = functions.filter(fn => fn.name === name);
    assert.equal(actual.length, 1, 'one installed function required: ' + name);
    assert.equal(actual[0].body_sha256, bodyHash, 'retained function drift: ' + name);
    result.push({name, source: file, body_sha256: bodyHash, definition_sha256: sha(actual[0].definition)});
  }
  return {accepted_source_commit: manifest.accepted_source_commit, functions: result};
}
