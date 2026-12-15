// News hook scheduling harness. Real source modules; controlled browser events, no DOM or hosted services.
// Based on the existing discovery hook harness, with observable event delivery.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const root = path.resolve(__dirname, '../..'), tick = () => new Promise(resolve => setImmediate(resolve));
function clientHookHarness(overrides = {}) {
  const cells = [], cache = new Map(), pending = [], listeners = new Map();
  let cursor = 0, dirty = true, render, current;
  const React = {
    useState(initial) {const i = cursor++; if (!cells[i]) cells[i] = {value: typeof initial === 'function' ? initial() : initial};
      const cell = cells[i]; return [cell.value, value => {const next = typeof value === 'function' ? value(cell.value) : value;
        if (!Object.is(cell.value, next)) {cell.value = next; dirty = true;}}];},
    useRef(initial) {const i = cursor++; if (!cells[i]) cells[i] = {current: initial}; return cells[i];},
    useEffect(effect, deps) {const i = cursor++, old = cells[i]; if (!old || !deps || deps.some((value, index) => !Object.is(value, old.deps?.[index])))
      pending.push(() => {old?.cleanup?.(); const cell = {deps, effect}; cells[i] = cell; cell.cleanup = effect();});},
    useLayoutEffect(effect, deps) {return React.useEffect(effect, deps);},
    useMemo(fn, deps) {const i = cursor++, old = cells[i]; if (!old || deps.some((value, index) => !Object.is(value, old.deps[index]))) cells[i] = {deps, value: fn()}; return cells[i].value;},
    useCallback(fn, deps) {return React.useMemo(() => fn, deps);},
  };
  const window = {
    scrollY: 0,
    setInterval, clearInterval,
    requestAnimationFrame(fn) {return setTimeout(fn, 0);}, cancelAnimationFrame(id) {clearTimeout(id);},
    addEventListener(type, fn) {if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn);},
    removeEventListener(type, fn) {listeners.get(type)?.delete(fn);},
  };
  function load(name) {
    const file = path.resolve(root, name), relative = path.relative(root, file).split(path.sep).join('/');
    if (Object.hasOwn(overrides, relative)) return overrides[relative];
    if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}}; cache.set(file, module);
    const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
      compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true}});
    const local = request => {
      if (request === 'react') return React;
      if (!request.startsWith('.')) return require(request);
      const resolved = path.resolve(path.dirname(file), request);
      return load(fs.existsSync(resolved) ? resolved : fs.existsSync(resolved+'.ts') ? resolved+'.ts' : resolved+'.tsx');
    };
    vm.runInThisContext('(function(module,exports,require,window){'+compiled.outputText+'\n})', {filename: file})(module, module.exports, local, window);
    return module.exports;
  }
  function draw() {let n = 0; while (dirty) {if (++n > 50) throw Error('hook_did_not_settle'); dirty = false; cursor = 0;
    current = render(); pending.splice(0).forEach(effect => effect());} return current;}
  return {load, get current() {return current;}, mount(fn) {render = fn; draw();},
    // Inspect a real render boundary before React commits its queued effects.
    // Tests using this mode close the harness without committing that render.
    renderWithoutEffects(fn) {render = fn; dirty = false; cursor = 0; current = render(); return current;},
    event(type, detail = {}) {for (const fn of [...listeners.get(type) ?? []]) fn(detail); draw();},
    async flush() {for (let n = 0; n < 6; n++) {draw(); await tick();} draw();},
    close() {for (const cell of cells) cell?.cleanup?.();},
    listenerCount(type) {return listeners.get(type)?.size ?? 0;}};
}
module.exports = {clientHookHarness};
