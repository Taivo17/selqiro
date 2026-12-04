'use strict';

// Small, deterministic hook host for the real source modules. It models effect
// cleanup, keyed image elements, observer visibility and image load/error events.
// It makes no HTTP requests; real Chromium coverage is recorded separately.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');

function frontendRuntime(language = 'en') {
  const modules = new Map(), inputs = new Map(), instances = new Set(), observers = new Set(), timers = new Map();
  const events = [];
  let current = null, now = 0, timerId = 0, imageId = 0;
  const same = (a, b) => !!a && !!b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  function slot(kind, initialize) {
    if (!current) throw new Error('hook_outside_render');
    const owner = current, index = owner.index++;
    if (!owner.hooks[index]) owner.hooks[index] = Object.assign(initialize(owner), {kind});
    if (owner.hooks[index].kind !== kind) throw new Error('hook_order_changed');
    return owner.hooks[index];
  }
  const hooks = {
    useState(initial) {
      const state = slot('state', owner => {
        const value = {value: typeof initial === 'function' ? initial() : initial};
        value.set = next => {
          if (!owner.live) return;
          const result = typeof next === 'function' ? next(value.value) : next;
          if (!Object.is(result, value.value)) { value.value = result; owner.dirty = true; }
        };
        return value;
      });
      return [state.value, state.set];
    },
    useRef(initial) { return slot('ref', () => ({value: {current: initial}})).value; },
    useMemo(create, deps) {
      const memo = slot('memo', () => ({deps: null, value: undefined}));
      if (!same(memo.deps, deps)) { memo.value = create(); memo.deps = deps; }
      return memo.value;
    },
    useCallback(callback, deps) { return hooks.useMemo(() => callback, deps); },
    useEffect(effect, deps) {
      const item = slot('effect', () => ({deps: null, cleanup: null, effect: null, pending: false}));
      if (!same(item.deps, deps)) { item.deps = deps; item.effect = effect; item.pending = true; }
    },
  };
  class Observer {
    constructor(callback, options) { this.callback = callback; this.options = options; this.elements = new Set(); observers.add(this); }
    observe(element) { this.elements.add(element); }
    disconnect() { this.elements.clear(); observers.delete(this); }
  }
  function setTimer(callback, delay) { const id = ++timerId; timers.set(id, {at: now + delay, callback}); return id; }
  const context = vm.createContext({console, setTimeout: setTimer, clearTimeout: id => timers.delete(id), IntersectionObserver: Observer});

  function load(name) {
    const file = path.resolve(root, name), relative = path.relative(root, file).split(path.sep).join('/');
    if (!file.startsWith(root + path.sep)) throw new Error('source_outside_root');
    if (relative === 'src/shared/i18n/V2LanguageProvider.tsx') return {
      useV2Translation: catalog => ({language, t: (key, values = {}) => {
        const text = catalog[language]?.[key] ?? catalog.en[key];
        if (typeof text !== 'string') throw new Error('unknown_translation:' + key);
        return text.replace(/\{([^}]+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));
      }}),
    };
    if (modules.has(file)) return modules.get(file).exports;
    const bytes = fs.readFileSync(file);
    inputs.set(relative, createHash('sha256').update(bytes).digest('hex'));
    const module = {exports: {}}; modules.set(file, module);
    const result = ts.transpileModule(bytes.toString(), {fileName: file, compilerOptions: {
      target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX,
    }});
    const localRequire = specifier => {
      if (specifier === 'react') return hooks;
      if (specifier === 'react/jsx-runtime') return require('react/jsx-runtime');
      if (!specifier.startsWith('.')) throw new Error('unexpected_test_dependency:' + specifier);
      const resolved = path.resolve(path.dirname(file), specifier);
      return load(fs.existsSync(resolved) ? resolved : fs.existsSync(resolved + '.ts') ? resolved + '.ts' : resolved + '.tsx');
    };
    vm.runInContext('(function(module,exports,require){' + result.outputText + '\n})', context, {filename: file})(module, module.exports, localRequire);
    return module.exports;
  }

  function findElements(tree, type) {
    if (Array.isArray(tree)) return tree.flatMap(item => findElements(item, type));
    if (!tree || typeof tree !== 'object') return [];
    return [...(tree.type === type ? [tree] : []), ...findElements(tree.props?.children, type)];
  }
  function createImage(key) {
    const image = {
      id: ++imageId, key, props: {}, complete: false, naturalWidth: 0, currentSrc: '', attributes: new Map(),
      getAttribute(name) { return this.attributes.get(name) ?? null; },
      setAttribute(name, value) {
        this.attributes.set(name, String(value));
        if (name === 'src') {
          this.complete = false; this.naturalWidth = 0; this.currentSrc = String(value);
          events.push({type: 'attach', id: this.id, src: String(value)});
        }
      },
      removeAttribute(name) {
        if (name === 'src' && this.attributes.has(name)) events.push({type: 'detach', id: this.id, src: this.attributes.get(name)});
        this.attributes.delete(name);
        if (name === 'src') { this.currentSrc = ''; this.complete = true; this.naturalWidth = 0; }
      },
    };
    return image;
  }
  function commitImage(instance) {
    const descriptor = instance.extract(instance.result);
    if (!descriptor) throw new Error('test_host_requires_one_image');
    const {key, ref, ...props} = descriptor;
    let image = instance.image;
    if (!image || image.key !== key) {
      if (image && image.props.ref) image.props.ref.current = null;
      image = instance.image = createImage(key);
    }
    if (!Object.is(props.src, image.props.src)) {
      if (props.src === undefined || props.src === null) image.removeAttribute('src');
      else image.setAttribute('src', props.src);
    }
    image.props = {...props, ref};
    ref.current = image;
  }
  function flush() {
    for (let pass = 0; pass < 100; pass++) {
      const dirty = [...instances].filter(instance => instance.live && instance.dirty);
      if (!dirty.length) return;
      for (const instance of dirty) {
        instance.dirty = false; instance.index = 0; current = instance;
        try { instance.result = instance.component(instance.props); }
        finally { current = null; }
        instance.renders += 1;
        commitImage(instance);
      }
      const pending = dirty.flatMap(instance => instance.hooks.filter(item => item.kind === 'effect' && item.pending));
      for (const effect of pending) { effect.cleanup?.(); effect.cleanup = null; }
      for (const effect of pending) { effect.pending = false; effect.cleanup = effect.effect() ?? null; }
    }
    throw new Error('render_loop');
  }
  function mount(component, props, extract = result => result) {
    const instance = {component, props, extract, hooks: [], index: 0, dirty: true, live: true, result: null, image: null, renders: 0};
    instances.add(instance); flush();
    return {
      get result() { return instance.result; }, get image() { return instance.image; }, get renders() { return instance.renders; },
      update(props) { instance.props = props; instance.dirty = true; flush(); },
      rerender() { instance.dirty = true; flush(); },
      intersect(visible = true) {
        for (const observer of [...observers]) if (observer.elements.has(instance.image)) observer.callback([{target: instance.image, isIntersecting: visible}]);
        flush();
      },
      load(width = 256) {
        instance.image.complete = true; instance.image.naturalWidth = width;
        instance.image.props.onLoad(); flush();
      },
      fail() {
        instance.image.complete = true; instance.image.naturalWidth = 0;
        instance.image.props.onError(); flush();
      },
      replayEffects() {
        const effects = instance.hooks.filter(item => item.kind === 'effect');
        for (const item of effects) { item.cleanup?.(); item.cleanup = null; }
        for (const item of effects) item.cleanup = item.effect() ?? null;
        flush();
      },
      unmount() {
        instance.live = false;
        for (const effect of instance.hooks.filter(item => item.kind === 'effect')) effect.cleanup?.();
        instance.image.props.ref.current = null; instances.delete(instance); flush();
      },
    };
  }
  function advance(milliseconds) {
    const end = now + milliseconds;
    while (true) {
      const next = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!next) break;
      now = next[1].at; timers.delete(next[0]); next[1].callback(); flush();
    }
    now = end;
  }
  return {load, mount, flush, advance, events, observers, inputs, findElements,
    thumbnailImage: tree => { const image = findElements(tree, 'img')[0]; return {key: image.key, ...image.props}; },
    dispose: () => { for (const instance of [...instances]) { instance.live = false; for (const hook of instance.hooks) hook.cleanup?.(); } instances.clear(); timers.clear(); },
  };
}

module.exports = {frontendRuntime};
