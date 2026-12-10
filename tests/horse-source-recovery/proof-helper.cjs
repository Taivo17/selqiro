'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const hash = value => createHash('sha256').update(value).digest('hex');
function installTypescript() {
  require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
  }).outputText, filename);
}
function sourceHashes(roots) {
  const files = new Map();
  function read(relative) {
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) || file.includes(path.sep + 'node_modules' + path.sep) || files.has(relative)) return;
    const bytes = fs.readFileSync(file); files.set(relative, {path: relative, sha256: hash(bytes)});
    if (/\.(?:[cm]?js|tsx?)$/.test(relative)) for (const item of ts.preProcessFile(bytes.toString('utf8'), true, true).importedFiles) {
      if (!item.fileName.startsWith('.')) continue;
      const target = path.resolve(path.dirname(file), item.fileName);
      const found = ['', '.ts', '.tsx', '.js', '.cjs', '.json', '/index.ts', '/index.tsx'].map(ext => target + ext)
        .find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      if (found) read(path.relative(root, found));
    }
  }
  roots.forEach(read);
  return [...files.values()].sort((a, b) => a.path.localeCompare(b.path));
}
function proofSuite(format, sourceRoots, boundary) {
  const report = {format, source_base: '46a5e53a4d56ce2026c765319263c3a54200f593',
    started_at: new Date().toISOString(), boundary, cases: [], failures: []};
  function recordTest(test, name, work) {
    test(name, {concurrency: false}, async () => {
      try {report.cases.push({name, ...(await work())});}
      catch (error) {report.failures.push({name, message: error.message}); throw error;}
    });
  }
  function save(filename) {
    const output = process.env.SELQIRO_HORSE_SOURCE_RECOVERY_OUTPUT
      ? path.resolve(process.env.SELQIRO_HORSE_SOURCE_RECOVERY_OUTPUT)
      : path.resolve(root, '../checks/horse-source-recovery');
    fs.mkdirSync(output, {recursive: true});
    report.finished_at = new Date().toISOString(); report.passed = report.failures.length === 0;
    report.source_hashes = sourceHashes(sourceRoots);
    report.source_hash_scope = 'Relative source dependency closure, including source at mocked import boundaries; not a claim that every hashed module executed.';
    fs.writeFileSync(path.join(output, filename), JSON.stringify(report, null, 2) + '\n');
  }
  return {recordTest, save};
}
module.exports = {root, hash, installTypescript, sourceHashes, proofSuite};
