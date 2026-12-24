'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {
  EMPTY_ADVERTISING_DRAFT_FIELDS: empty,
  ADVERTISING_DRAFT_LIMITS: limits,
  parseAdvertisingDraftFields: parse,
  serializeAdvertisingDraftFields: serialize,
  validateAdvertisingDraftFields: validate,
  normalizeAdvertisingDestination: destination,
} = load('src/features/advertising-draft/model/creative.ts');
const valid = (overrides = {}) => ({...empty, advertiserName: 'Näidispood', headline: 'Leia uus lemmik',
  description: 'Vaata meie tooteid ja võta ühendust.', destinationUrl: 'https://example.com/products',
  countryCode: 'EE', surface: 'products', ...overrides});

test('a complete creative keeps explicit market/surface and has no preview-completeness issues', () => {
  assert.deepEqual(validate(valid()), {});
  for (const surface of ['products', 'services', 'jobs']) assert.deepEqual(validate(valid({surface})), {});
  assert.deepEqual(validate(valid({countryCode: 'FI'})), {});
  assert.equal(validate(valid({countryCode: 'ee'})).countryCode, 'countryRequired');
  assert.equal(validate(valid({countryCode: 'ZZ'})).countryCode, 'countryRequired');
  assert.equal(validate(valid({surface: 'all'})).surface, 'surfaceRequired');
});

test('empty and partly typed drafts round-trip exactly without becoming ready', () => {
  assert.deepEqual(parse(serialize(empty)), empty);
  const partial = {...empty, advertiserName: '  pooleli  ', destinationUrl: 'https://pooleli', description: 'Esimene rida\nTeine rida'};
  assert.deepEqual(parse(serialize(partial)), partial);
  assert.equal(validate(partial).destinationUrl, 'destinationInvalid');
  assert.equal(validate(partial).headline, 'headlineRequired');
  assert.equal(validate(partial).countryCode, 'countryRequired');
  assert.equal(validate(partial).surface, 'surfaceRequired');
  assert.equal(Object.keys(validate(empty)).length, 5);
  assert.equal(validate({...empty, presentation: {...empty.presentation, format: 'card'}}).description, 'descriptionRequired');
});

test('persistence refuses wrong versions, extra fields, invalid types and broken JSON', () => {
  for (const value of [null, {}, '', '{', '[]', '{}',
    JSON.stringify({version: 99, fields: valid()}),
    JSON.stringify({version: 1, fields: valid(), active: true}),
    JSON.stringify({version: 1, fields: valid({published: true})}),
    JSON.stringify({version: 1, fields: valid({headline: 123})}),
    JSON.stringify({version: 1, fields: valid({surface: 'everything'})}),
    JSON.stringify({version: 1, fields: valid({countryCode: 'ZZ'})}),
    ' '.repeat(16001)]) assert.equal(parse(value), null);
  assert.throws(() => serialize(valid({headline: 123})), /advertising_draft_invalid/);
  assert.throws(() => serialize(valid({active: true})), /advertising_draft_invalid/);
});

test('text limits are exact and agree with input maxlength code-unit counts', () => {
  for (const field of ['advertiserName', 'headline', 'description']) {
    const atLimit = valid({[field]: 'x'.repeat(limits[field])});
    assert.deepEqual(parse(serialize(atLimit)), atLimit);
    assert.equal(validate(atLimit)[field], undefined);
    const over = valid({[field]: 'x'.repeat(limits[field] + 1)});
    assert.ok(validate(over)[field]);
    assert.equal(parse(JSON.stringify({version: 1, fields: over})), null);
    assert.throws(() => serialize(over), /advertising_draft_invalid/);
  }
  const tooLongUrl = valid({destinationUrl: 'https://example.com/' + 'a'.repeat(2048)});
  assert.equal(validate(tooLongUrl).destinationUrl, 'destinationInvalid');
  assert.throws(() => serialize(tooLongUrl), /advertising_draft_invalid/);
});

test('normalized URLs show the actual ASCII destination domain and keep path/query/fragment', () => {
  assert.deepEqual(destination(' HTTPS://SHOP.Example.COM:443/a?q=1#item '), {
    href: 'https://shop.example.com/a?q=1#item', domain: 'shop.example.com', kind: 'external',
  });
  assert.deepEqual(destination('https://müüja.ee/tooted'), {
    href: 'https://xn--mja-hoaa.ee/tooted', domain: 'xn--mja-hoaa.ee', kind: 'external',
  });
  for (const host of ['selqiro.com', 'www.selqiro.com', 'selqiro.vercel.app']) {
    assert.equal(destination(`https://${host}/v2/profile/naited`).kind, 'selqiro');
  }
  assert.equal(destination('https://selqiro.com.example.net/').kind, 'external');
  assert.equal(destination('https://another.selqiro.com/').kind, 'external');
});

test('unsafe schemes, credentials, malformed authorities and obfuscated controls are refused', () => {
  for (const raw of ['http://example.com', 'javascript:alert(1)', 'data:text/html,test',
    '//example.com', 'example.com', 'https:/example.com', 'https:\\example.com',
    'https://name:secret@example.com', 'https://name@example.com', 'https://@example.com', 'https://:@example.com', 'https://example.com:8443',
    'https://example.com/with space', 'https://example.com/\nnext', '\nhttps://example.com',
    'https://exa\u200bmple.com', 'https://example.com/\u202etxt',
    'https://-bad.com', 'https://bad-.com', 'https://example..com', 'https://example.com.']) {
    assert.equal(destination(raw), null, raw);
  }
});

test('local destinations and all IP-literal forms are refused without making network requests', () => {
  for (const raw of ['https://localhost', 'https://portal', 'https://a.localhost', 'https://a.local',
    'https://a.internal', 'https://a.lan', 'https://a.home', 'https://a.test', 'https://a.invalid',
    'https://a.onion', 'https://router.home.arpa', 'https://127.0.0.1', 'https://10.0.0.1', 'https://192.168.1.1',
    'https://169.254.169.254', 'https://8.8.8.8', 'https://2130706433', 'https://0x7f000001',
    'https://0177.0.0.1', 'https://[::1]', 'https://[2001:4860:4860::8888]']) assert.equal(destination(raw), null, raw);
});

test('the draft codec copies data and excludes account, payment, price and activation authority', () => {
  const fields = valid();
  const restored = parse(serialize(fields));
  fields.headline = 'Edited later';
  assert.equal(restored.headline, 'Leia uus lemmik');
  assert.ok(Object.isFrozen(restored));
  assert.ok(Object.isFrozen(empty));
  assert.deepEqual(Object.keys(restored).sort(), Object.keys(empty).sort());
  assert.deepEqual(Object.keys(JSON.parse(serialize(valid()))).sort(), ['fields', 'presentation', 'version']);
  const target = destination('https://selqiro.com/v2/listing/example');
  assert.ok(Object.isFrozen(target));
  assert.equal(target.kind, 'selqiro'); // Classification is not an ownership/eligibility result.
  assert.equal(target.eligible, undefined);
  assert.equal(restored.purchasable, undefined);
});

test('legacy browser drafts upgrade to country targeting without losing their text', () => {
  const legacy = {advertiserName: 'Klubi', headline: 'Trenn', description: 'Sport', destinationUrl: 'https://example.com', countryCode: 'EE', surface: 'jobs'};
  const restored = parse(JSON.stringify({version: 1, fields: legacy}));
  assert.deepEqual(restored, {...legacy, scope: 'country', centerId: '', radiusKm: '25', presentation: {...empty.presentation, format: 'card'}});
  assert.equal(JSON.parse(serialize(restored)).version, 3);
  assert.deepEqual(parse(serialize(restored)), restored);
});

test('existing server V2 drafts restore as cards and retain their exact country or local audience', () => {
  const {presentation: omitted, ...fields} = valid({scope: 'local', centerId: '12345678-1234-4234-8234-123456789012'});
  const restored = parse(JSON.stringify({version: 2, fields}));
  assert.equal(omitted.format, 'banner');
  assert.deepEqual(restored, {...fields, presentation: {...empty.presentation, format: 'card'}});
  assert.deepEqual(parse(serialize(restored)), restored);
});

test('local target accepts only three bounded radii and an explicit center while unfinished drafts remain saveable', () => {
  const centerId = '12345678-1234-4234-8234-123456789012';
  for (const radiusKm of ['10', '25', '50']) {
    const fields = valid({scope: 'local', centerId, radiusKm});
    assert.deepEqual(parse(serialize(fields)), fields); assert.deepEqual(validate(fields), {});
  }
  const unfinished = valid({scope: 'local'});
  assert.deepEqual(parse(serialize(unfinished)), unfinished);
  assert.equal(validate(unfinished).centerId, 'placeRequired');
  for (const extra of [{radiusKm: '51'}, {radiusKm: '0'}, {radiusKm: 50}, {centerId: 'free text'},
    {centerId, countryCode: ''}, {scope: 'country', centerId}, {latitude: 58.8}, {scope: 'world'}]) {
    assert.throws(() => serialize(valid({scope: 'local', ...extra})), /advertising_draft_invalid/);
  }
});

test('editing preserves a rejected destination and the user can replace it with a direct campaign URL', () => {
  for (const suffix of ['?password=secret','?url=%2F%2Fother.example.com','?next=+https://other.example.com','#code=secret']) {
    const draft = valid({destinationUrl:'https://shop.example.com/'+suffix});
    assert.equal(validate(draft).destinationUrl,'destinationInvalid');
    assert.deepEqual(parse(serialize(draft)),draft);
  }
  assert.deepEqual(validate(valid({destinationUrl:'https://shop.example.com/õli?utm_source=selqiro&id=3'})),{});
});

test('the real destination field links the localized error and clears it after correction', () => {
  const {language} = require('../helpers/jobs-public-loader.cjs');
  const {React,renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
  for (const locale of ['et','en']) {
    const view = loader({'src/shared/i18n/V2LanguageProvider.tsx':language(locale)});
    const Fields = view('src/features/advertising-draft/components/AdvertisingFields.tsx').default;
    const messages = view('src/features/advertising-draft/model/messages.ts').advertisingDraftMessages[locale];
    for (const rejected of [true,false]) {
      const fields = valid({destinationUrl:'https://shop.example.com/' + (rejected?'?token=private':'?id=3')});
      const issues = validate(fields);
      const html = renderToStaticMarkup(React.createElement(Fields,{fields,disabled:false,onChange(){},
        issues:issues.destinationUrl?{destinationUrl:messages[issues.destinationUrl]}:{}}));
      const input = html.match(/<input[^>]*name="destinationUrl"[^>]*>/)?.[0];
      assert.ok(input && input.includes('aria-invalid="'+rejected+'"'));
      assert.ok(html.includes(messages.destinationHelp));
      assert.equal(html.includes(messages.destinationInvalid),rejected);
      assert.equal(input.includes('destinationUrl-issue'),rejected);
      assert.ok(!html.includes('href="https://shop.example.com/'));
    }
  }
});
