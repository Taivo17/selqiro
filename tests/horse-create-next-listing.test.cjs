'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {createFixture, nodes} = require('./helpers/horse-publication-timing-create-fixture.cjs');
const {clientHookHarness} = require('./helpers/horse-publication-timing-hook-harness.cjs');
const {id, deferred, until} = require('./helpers/horse-publication-timing-fixture.cjs');
const messages = require('../src/features/horse-publication/model/horsePublicationMessages.ts').horsePublicationMessages;

function layout(h) {
  const all = nodes(h.h.current), actions = all.filter(node => node.type === 'HorsePublicationAction');
  const fields = all.find(node => node.type === 'fieldset'
    && nodes(node).some(child => child.type === 'ListingCreateContentTypeSelector'));
  assert.equal(actions.length, 1, 'one publication action owns the current horse state');
  return {action: actions[0], fields, above: all.indexOf(actions[0]) < all.indexOf(fields)};
}
function actionHarness(language, props) {
  const h = clientHookHarness({
    'next/link': {__esModule: true, default: 'a'},
    'src/shared/i18n/V2LanguageProvider.tsx': {useV2Translation: catalog => ({language, t: key => catalog[language][key]})},
    'src/features/horse-offer-edit/components/OwnerHorseOfferEditFields.tsx': {__esModule: true, default: 'OwnerFields'},
    'src/features/horse-publication/components/HorsePublicationTimingDetails.tsx': {__esModule: true, default: 'Timing'},
  });
  const Action = h.load('src/features/horse-publication/components/HorsePublicationAction.tsx').default;
  h.mount(() => Action(props));
  return h;
}
function nextButton(h, language = 'et') {
  return nodes(h.current).find(node => node.type === 'button' && node.props.children === messages[language].newListing);
}

test('editing keeps Publish after the form; confirmed success puts the result before hidden horse fields', async () => {
  await createFixture(async h => {
    assert.equal(layout(h).above, false); assert.equal(layout(h).fields.props.hidden, false);
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    assert.equal(h.action().view.phase, 'published'); assert.ok(h.action().view.confirmed);
    assert.equal(layout(h).above, true); assert.equal(layout(h).fields.props.hidden, true);
    assert.equal(layout(h).fields.props.disabled, true); assert.ok(h.f.journal, 'success remains reviewable until explicit next');
    assert.equal(h.f.calls.filter(call => call.action === 'publish').length, 1);
    assert.equal(h.action().canDownloadTiming(), true);
  }, {count: 0});
});

test('restored published result is visible before a fresh blank horse form without automatic reset or republish', async () => {
  await createFixture(async h => {
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    const journal = structuredClone(h.f.journal), session = h.action().session;
    h.allowed = false; h.rerender(); await h.h.flush();
    h.form.title.value = ''; h.form.description.value = ''; h.form.files = [];
    h.allowed = true; h.rerender(); await h.h.flush();
    assert.notEqual(h.action().session, session); assert.equal(h.action().view.phase, 'published');
    assert.equal(layout(h).above, true); assert.equal(layout(h).fields.props.hidden, true);
    assert.deepEqual(h.f.journal, journal); assert.equal(h.f.calls.filter(call => call.action === 'publish').length, 1);
  }, {count: 0});
});

test('explicit next uses the guarded reset once, reveals the form and moves focus only after success', async () => {
  await createFixture(async h => {
    const finished = [], focus = [];
    h.props.entry.finishHorse = (...args) => finished.push(args);
    nodes(h.h.current).find(node => node.type === 'h1').props.ref.current = {
      focus() {focus.push('focus');}, scrollIntoView(options) {focus.push(options);},
    };
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    const previousKey = h.f.journal.requestKey, props = h.action(), reset = props.session.reset;
    let resetting;
    props.session.reset = callback => (resetting = reset(callback));
    const action = actionHarness('et', props);
    try {nextButton(action).props.onClick(); await resetting; await h.h.flush();}
    finally {action.close();}
    assert.equal(h.action().view.phase, 'editing'); assert.equal(layout(h).above, false);
    assert.equal(layout(h).fields.props.hidden, false); assert.equal(h.f.journal, null);
    assert.deepEqual(finished, [[previousKey, true]]); assert.deepEqual(focus, ['focus', {block: 'start'}]);
    h.rerender(); await h.h.flush(); assert.equal(focus.length, 2);
    assert.equal(h.f.calls.filter(call => call.action === 'publish').length, 1);
  }, {count: 0});
});

test('busy operation stays visible above locked fields and cannot offer a next-listing reset', async () => {
  const gate = deferred();
  await createFixture(async h => {
    h.f.hooks.prepare = () => gate.promise;
    await h.accept(); const operation = h.action().onSubmit();
    await until(() => h.f.calls.some(call => call.action === 'prepare')); await h.h.flush();
    assert.equal(h.action().view.phase, 'busy'); assert.equal(layout(h).above, true);
    assert.equal(layout(h).fields.props.hidden, true);
    const action = actionHarness('et', h.action());
    try {assert.equal(nextButton(action), undefined);}
    finally {action.close(); gate.resolve(); await operation; await h.h.flush();}
  }, {count: 0});
});

test('unknown outcome keeps recovery at the top and retains the exact journal without a new-listing action', async () => {
  await createFixture(async h => {
    h.f.hooks.publish = () => {throw Error('reply lost');};
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    const journal = structuredClone(h.f.journal);
    assert.equal(h.action().view.phase, 'unknown'); assert.equal(layout(h).above, true);
    assert.equal(layout(h).fields.props.hidden, true);
    const action = actionHarness('et', h.action());
    try {
      assert.equal(nextButton(action), undefined);
      assert.ok(nodes(action.current).some(node => node.type === 'button' && node.props.children === messages.et.checkResult));
    } finally {action.close();}
    await h.action().session.reset(h.action().onReset); await h.h.flush();
    assert.deepEqual(h.f.journal, journal); assert.equal(h.action().view.phase, 'unknown');
  }, {count: 0});
});

test('next-listing click cannot clear a newer tab intent or reveal and focus a replacement form', async () => {
  await createFixture(async h => {
    const finished = [], focus = [];
    h.props.entry.finishHorse = (...args) => finished.push(args);
    nodes(h.h.current).find(node => node.type === 'h1').props.ref.current = {
      focus() {focus.push('focus');}, scrollIntoView() {focus.push('scroll');},
    };
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    const props = h.action(), newer = structuredClone(h.f.journal);
    newer.requestKey = id(77); newer.command.requestKey = id(77);
    globalThis.localStorage.setItem([...h.saved.keys()][0], JSON.stringify(newer));
    const action = actionHarness('et', props), reset = props.session.reset; let resetting;
    props.session.reset = callback => (resetting = reset(callback));
    try {nextButton(action).props.onClick(); await resetting; await h.h.flush();}
    finally {action.close();}
    assert.deepEqual(h.f.journal, newer); assert.deepEqual(finished, []); assert.deepEqual(focus, []);
    assert.equal(h.action().view.phase, 'unknown'); assert.equal(layout(h).above, true);
    assert.equal(layout(h).fields.props.hidden, true);
  }, {count: 0});
});

test('captured next-listing handler loses authority immediately when the actor no longer owns the form', async () => {
  await createFixture(async h => {
    const finished = [];
    h.props.entry.finishHorse = (...args) => finished.push(args);
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    const props = h.action(), journal = structuredClone(h.f.journal), reset = props.session.reset;
    const action = actionHarness('et', props); let resetting;
    props.session.reset = callback => (resetting = reset(callback));
    try {
      const click = nextButton(action).props.onClick;
      h.allowed = false; click(); await resetting; await h.h.flush();
    } finally {action.close();}
    assert.deepEqual(h.f.journal, journal); assert.deepEqual(finished, []);
    assert.equal(h.f.calls.filter(call => call.action === 'publish').length, 1);
  }, {count: 0});
});

for (const language of ['en', 'et']) test(language + ': next listing is the first prominent result action and owner editing is unchanged', async () => {
  await createFixture(async h => {
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    const props = h.action(), action = actionHarness(language, props);
    try {
      const all = nodes(action.current), next = nextButton(action, language);
      assert.ok(next); assert.match(next.props.className, /bg-amber-300/);
      assert.equal(all.filter(node => node.type === 'button')[0], next);
      assert.ok(all.indexOf(next) < all.findIndex(node => node.type === 'a'));
      assert.ok(all.some(node => node.type === 'p' && node.props.children === messages[language].nextListingHelp));
    } finally {action.close();}
    for (const extra of [{ready: false}, {editing: true, ownerEdit: true}]) {
      const variant = actionHarness(language, {...props, ...extra});
      try {
        if (extra.ready === false) assert.equal(nextButton(variant, language).props.disabled, true);
        else {
          assert.equal(nextButton(variant, language), undefined);
          assert.equal(nodes(variant.current).some(node => node.type === 'button'), false);
          assert.equal(nodes(variant.current).some(node => node.props?.children === messages[language].nextListingHelp), false);
        }
      } finally {variant.close();}
    }
  }, {count: 0});
});
