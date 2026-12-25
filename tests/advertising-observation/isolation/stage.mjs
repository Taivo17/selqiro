// Build a private, disposable fixture tree before spawning the worker.
// Only the trusted parent needs the compiler and repository access.
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import ts from 'typescript';

const here = import.meta.dirname;
const root = resolve(here, '../../..');
const base = 'src/server/advertising-destination/';
const sources = [
  ...['observe','directAuthority','redirectAuthority','authority','landing','policy'].map(name => base + name),
  'src/entities/advertising-link-safety/model/protocol',
  ...['protocol','presentation','destination','reviewDestination'].map(name => 'src/entities/advertising-draft/model/'+name),
  'src/entities/location/model/countries',
  'src/entities/location/model/countries.generated',
  'src/shared/profile-media/coverFit',
];

function compileFilter(directory) {
  const built = spawnSync('/usr/bin/cc', [
    '-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-fPIC', '-shared',
    '-Wl,-z,now,-z,relro,-z,noexecstack', join(here, 'lockdown.c'), '-o', 'lockdown.node',
  ], {
    cwd:directory, env:{PATH:'/usr/bin:/bin', LANG:'C', TMPDIR:directory},
    stdio:'ignore', timeout:15_000, killSignal:'SIGKILL',
  });
  if (built.error || built.status !== 0) throw new Error('offline_filter_build_failed');
}

export function prepare() {
  if (process.platform !== 'linux' || process.arch !== 'x64' || !process.versions.node.startsWith('24.'))
    throw new Error('offline_worker_requires_linux_x64_node24');
  const directory = mkdtempSync('/tmp/selqiro-observation-');
  const remove = () => rmSync(directory, {force:true, recursive:true});
  function put(file, content) {
    const target = join(directory, file);
    mkdirSync(dirname(target), {recursive:true, mode:0o700});
    writeFileSync(target, content, {mode:0o600, flag:'wx'});
  }
  try {
    compileFilter(directory);
    put('package.json', '{"type":"commonjs","private":true}');
    put('node_modules/server-only/index.js', 'module.exports = {};');
    for (const name of sources) {
      const fileName = name+'.ts';
      const source = readFileSync(join(root, fileName), 'utf8');
      const code = ts.transpileModule(source, {fileName, compilerOptions:{
        target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS, esModuleInterop:true,
      }});
      put(name+'.js', code.outputText);
    }
    // Never stage the real transports. Supply the same two override points
    // used by the normal test loader without staging TypeScript or VM helpers.
    put(base+'network.js', 'module.exports = {};');
    put(base+'exchange.js', 'module.exports = {};');
    put('tests/helpers/jobs-public-loader.cjs', readFileSync(join(here, 'compiled-loader.cjs')));
    const fixture = 'tests/advertising-destination/lease-fixture.cjs';
    put(fixture, readFileSync(join(root, fixture)));
    put('tests/advertising-observation/isolation/observer.cjs', readFileSync(join(here, 'observer.cjs')));
    copyFileSync(join(here, 'worker.cjs'), join(directory, 'worker.cjs'));
    return {directory, remove};
  } catch (error) {
    remove();
    throw error;
  }
}
