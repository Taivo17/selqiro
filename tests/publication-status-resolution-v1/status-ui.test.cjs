// Actual SSR client components; no browser, clipboard or live network is used.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');
for (const extension of ['.ts', '.tsx']) require.extensions[extension] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
}).outputText, filename);
const {React, jsxRuntime, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const {getCatalogTranslation} = require('../../lib/i18n/useTranslation.ts');
let language = 'et', Action;
const original = Module._load;
Module._load = function(spec, parent, ...args) {
  if (spec === 'react') return React;
  if (spec === 'react/jsx-runtime') return jsxRuntime;
  if (spec === 'next/link') return {__esModule: true, default: 'a'};
  const resolved = spec.startsWith('.') ? path.resolve(path.dirname(parent.filename), spec) : spec;
  if (resolved.endsWith('/src/shared/i18n/V2LanguageProvider')) return {useV2Translation: catalog =>
    ({language, t: (key, params) => getCatalogTranslation(language, catalog, key, params)})};
  if (resolved.endsWith('/src/shared/supabase/browserClient')) return {supabaseBrowserClient: {}};
  return original.call(this, spec, parent, ...args);
};
try {Action = require('../../src/features/listing-create/components/OrdinaryPublicationAction.tsx').default;}
finally {Module._load = original;}
const actor = {userId: '81000000-0000-4000-8000-000000000001', identityId: '81000000-0000-4000-8000-000000000002'};
const controller = {enabled: true, actor, contextReady: true, contextError: null, epoch: {current: 1},
  canAct: () => true, session: {current: null}};
const render = () => renderToStaticMarkup(React.createElement(Action, {controller, fields: {}, title: '', description: '', files: [],
  onNew() {}, onCaptureSubmission() {}, onSubmittingChange() {}}));

for (const locale of ['et', 'en']) test(`status timeout uses simple ${locale} copy and keeps technical evidence inside details`, () => {
  language = locale; controller.view = {phase: 'unknown', message: 'publicationStatusTimedOut', snapshot: null, receipt: null,
    recovery: {code: 'status_timeout', stage: 'status', ignoredSecret: 'never-export-me', statusReport: {
      format: 'selqiro-publication-status-failure-v1', code: 'read_deadline', upstreamHttpStatus: null, sqlstate: null}}};
  const html = render(), main = html.replace(/<details[\s\S]*?<\/details>/g, '');
  assert.match(main, locale === 'et' ? /Sinu salvestatud katse on alles/ : /Your saved attempt is still available/);
  assert.match(html, /selqiro-publication-status-failure-v1/); assert.match(html, /read_deadline/);
  assert.doesNotMatch(main, /read_deadline|status_timeout|SQLSTATE|statusReport/);
  assert.doesNotMatch(html, /never-export-me|ignoredSecret|Lisa järgmine kuulutus|Add another listing/);
  assert.match(html, locale === 'et' ? /Kontrolli tulemust/ : /Check result/);
});

test('SQL failure details show only validated codes and reject an augmented raw upstream report', () => {
  language = 'et'; const statusReport = {format: 'selqiro-publication-status-failure-v1', code: 'lock_not_available', upstreamHttpStatus: 500, sqlstate: '55P03'};
  controller.view = {phase: 'unknown', message: 'publicationServiceUnavailable', snapshot: null, receipt: null,
    recovery: {code: 'service_unavailable', stage: 'status', httpStatus: 503, statusReport}};
  const html = render(); assert.match(html, /55P03/); assert.match(html, /upstreamHttpStatus/);
  assert.doesNotMatch(html.replace(/<details[\s\S]*?<\/details>/g, ''), /55P03|lock_not_available|upstreamHttpStatus/);
  controller.view.recovery.statusReport = {...statusReport, message: 'private-unfiltered-message'};
  const invalid = render(); assert.doesNotMatch(invalid, /private-unfiltered-message|55P03|statusReport/);
});
