import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile, readdir} from 'node:fs/promises';

export async function productionCssFiles(directory) {
  return (await Promise.all((await readdir(directory, {withFileTypes: true})).map(entry => entry.isDirectory()
    ? productionCssFiles(path.join(directory, entry.name)) : entry.name.endsWith('.css') ? [path.join(directory, entry.name)] : []))).flat();
}

/** Bind the candidate's real CSS-module names, including modules whose empty SSR state has no HTML. */
export async function productionCssModule(cssRoot, moduleName, localNames) {
  const files = await productionCssFiles(path.join(cssRoot, '.next/static'));
  assert.ok(files.length, 'Build the candidate before testing: production CSS is required.');
  const css = (await Promise.all(files.map(file => readFile(file, 'utf8')))).join('\n');
  const identifiers = new Set([...css.matchAll(/\.([A-Za-z_][\w-]*)/g)].map(match => match[1]));
  // Next's production minifier can remove the module filename, retaining only
  // an opaque shared prefix and each local export name. Identify that module
  // by its entire required export set, never by inventing a hash or CSS rule.
  const first = localNames[0];
  const prefixes = [...identifiers].filter(value => value.endsWith('_' + first))
    .map(value => value.slice(0, -first.length))
    .filter(prefix => localNames.every(name => identifiers.has(prefix + name)));
  if (prefixes.length === 1) return Object.fromEntries(localNames.map(name => [name, prefixes[0] + name]));
  return Object.fromEntries(localNames.map(name => {
    const matches = [...identifiers].filter(value => value.includes(moduleName) && (value.endsWith('_' + name) || value.includes('_' + name + '__')));
    assert.equal(matches.length, 1, `Exactly one production class for ${moduleName}.${name}: ${matches.join(', ')}`);
    return [name, matches[0]];
  }));
}

export const featuredRailLocals = ['section', 'header', 'actions', 'arrows', 'control', 'all', 'viewport', 'item'];
