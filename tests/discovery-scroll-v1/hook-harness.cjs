'use strict';
// Deterministic hook scheduling around actual modules. This is not a React DOM
// or browser implementation; the separate Chromium fixture covers that boundary.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const root = path.resolve(__dirname, '../..'), tick = () => new Promise(resolve => setImmediate(resolve));
function hookHarness(overrides = {}) {
  const cells = [], cache = new Map(), pending = [], timers = new Map();
  let cursor = 0, dirty = true, render, current, timerId = 0;
  const React = {
    useState(initial) {const i = cursor++; if (!cells[i]) cells[i] = {value: typeof initial === 'function' ? initial() : initial};
      const cell = cells[i]; return [cell.value, value => {const next = typeof value === 'function' ? value(cell.value) : value;
        if (!Object.is(cell.value, next)) {cell.value = next; dirty = true;}}];},
    useRef(initial) {const i = cursor++; if (!cells[i]) cells[i] = {current: initial}; return cells[i];},
    useEffect(effect, deps) {const i = cursor++, old = cells[i]; if (!old || !deps || deps.some((value, index) => !Object.is(value, old.deps?.[index])))
      pending.push(() => {old?.cleanup?.(); const cell = {deps, effect}; cells[i] = cell; cell.cleanup = effect();});},
    useMemo(fn, deps) {const i = cursor++, old = cells[i]; if (!old || deps.some((value, index) => !Object.is(value, old.deps[index]))) cells[i] = {deps, value: fn()}; return cells[i].value;},
    useCallback(fn, deps) {return React.useMemo(() => fn, deps);},
    useSyncExternalStore(subscribe, snapshot) {React.useEffect(() => subscribe(() => {dirty = true;}), [subscribe]); return snapshot();},
  };
  const window = {setTimeout(fn) {const id = ++timerId; timers.set(id, fn); return id;}, clearTimeout(id) {timers.delete(id);},
    addEventListener() {}, removeEventListener() {}};
  function load(name) {
    const file = path.resolve(root, name), relative = path.relative(root, file).split(path.sep).join('/');
    if (Object.hasOwn(overrides, relative)) return overrides[relative];
    if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}}; cache.set(file, module);
    const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true}});
    const local = request => {
      if (request === 'react') return React;
      if (!request.startsWith('.') && !request.startsWith('@/')) return require(request);
      const resolved = request.startsWith('@/') ? path.join(root, request.slice(2)) : path.resolve(path.dirname(file), request);
      return load(fs.existsSync(resolved) ? resolved : fs.existsSync(resolved + '.ts') ? resolved + '.ts' : resolved + '.tsx');
    };
    vm.runInThisContext('(function(module,exports,require,window){' + compiled.outputText + '\n})', {filename: file})(module, module.exports, local, window);
    return module.exports;
  }
  function draw() {let n = 0; while (dirty) {if (++n > 50) throw Error('hook_did_not_settle'); dirty = false; cursor = 0; current = render(); pending.splice(0).forEach(effect => effect());} return current;}
  return {load, get current() {return current;}, mount(fn) {render = fn; draw();}, rerender() {dirty = true; draw();},
    async flush() {for (let n = 0; n < 6; n++) {draw(); await tick();} draw();},
    fireTimers() {const work = [...timers.values()]; timers.clear(); work.forEach(fn => fn());},
    replayEffects() {for (const cell of cells) if (cell?.effect) {cell.cleanup?.(); cell.cleanup = cell.effect();} draw();},
    close() {for (const cell of cells) cell?.cleanup?.();}};
}
module.exports = {hookHarness};
