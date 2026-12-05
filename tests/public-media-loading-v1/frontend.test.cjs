'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {frontendRuntime} = require('./frontend-runtime.cjs');
const MEDIA = 'src/shared/media/';
const base = '/api/v2/service-media/11111111-1111-4111-8111-111111111111/';
const photo = index => ({id: 'photo-' + index, src: base + index});

function setup(t, language = 'en') {
  const runtime = frontendRuntime(language);
  t.after(() => runtime.dispose());
  const {usePublicImage, PUBLIC_IMAGE_DEADLINE_MS} = runtime.load(MEDIA + 'usePublicImage.ts');
  const {PublicPhotoThumbnail} = runtime.load(MEDIA + 'PublicPhotoThumbnail.tsx');
  return {...runtime, deadline: PUBLIC_IMAGE_DEADLINE_MS,
    image: (source, defer = true) => runtime.mount(props => usePublicImage(props.source, props.defer), {source, defer}),
    thumbnail: (props = {}) => runtime.mount(PublicPhotoThumbnail, {
      photo: photo(0), index: 0, count: 10, selected: false, mainImageReady: false, onSelect: () => {}, ...props,
    }, runtime.thumbnailImage),
  };
}

test('background demand keeps three active reads while all ten eventually complete', t => {
  const r = setup(t), {createPublicImageDemandScheduler} = r.load(MEDIA + 'publicImageDemand.ts');
  const pool = createPublicImageDemandScheduler();
  const started = [], releases = new Map();
  let active = 0, peak = 0;
  for (let index = 0; index < 10; index++) pool.acquire(release => {
    started.push(index); active++; peak = Math.max(peak, active);
    releases.set(index, () => {active--; release();});
  }, () => assert.fail('unexpected queue rejection'));
  assert.deepEqual(started, [0, 1, 2]);
  for (let index = 0; index < 10; index++) releases.get(index)();
  assert.deepEqual(started, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(peak, 3); assert.equal(active, 0);
});

test('bounded backlog rejects overflow and queued/active cancellation is idempotent', t => {
  const r = setup(t), {createPublicImageDemandScheduler} = r.load(MEDIA + 'publicImageDemand.ts');
  const pool = createPublicImageDemandScheduler({concurrent: 1, queued: 2});
  const started = [], releases = new Map(); let rejected = 0;
  const add = id => pool.acquire(release => {started.push(id); releases.set(id, release);}, () => rejected++);
  const cancelA = add('a'), cancelB = add('b'); add('c'); add('overflow');
  assert.equal(rejected, 1); cancelB(); cancelB(); add('d');
  cancelA(); cancelA(); releases.get('a')();
  assert.deepEqual(started, ['a', 'c']);
  releases.get('c')(); releases.get('d')();
  assert.deepEqual(started, ['a', 'c', 'd']);
});

test('synchronous completion drains a bounded queue without reentrant over-allocation', t => {
  const r = setup(t), {createPublicImageDemandScheduler} = r.load(MEDIA + 'publicImageDemand.ts');
  const pool = createPublicImageDemandScheduler({concurrent: 1, queued: 1000});
  let first, completed = 0;
  pool.acquire(release => {first = release;}, () => assert.fail());
  for (let index = 0; index < 1000; index++) pool.acquire(release => {completed++; release();}, () => assert.fail());
  first(); assert.equal(completed, 1000);
});

test('offscreen cards and horizontally clipped thumbnails have no source until observed', t => {
  const r = setup(t), image = r.image(base + 0);
  assert.equal(image.result.src, undefined); assert.equal(r.events.length, 0);
  image.intersect(false); assert.equal(image.result.src, undefined);
  assert.equal([...r.observers][0].options.rootMargin, '250px 0px');
  image.intersect(); assert.equal(image.result.src, base + 0);
});

test('real image hooks share the three-slot lane and display all ten images', t => {
  const r = setup(t), images = Array.from({length: 10}, (_, index) => r.image(base + index));
  for (const image of images) image.intersect();
  assert.deepEqual(images.filter(image => image.result.src).map(image => image.result.src), [base + 0, base + 1, base + 2]);
  for (let index = 0; index < 10; index++) {
    assert.equal(images[index].result.src, base + index);
    images[index].load();
    assert.equal(images[index].result.loaded, true);
    assert.ok(images.filter(image => image.result.src && !image.result.loaded).length <= 3);
  }
  assert.equal(images.filter(image => image.result.loaded).length, 10);
});

test('selected main and viewer reads start immediately despite a full background lane', t => {
  const r = setup(t), background = [0, 1, 2, 3].map(index => r.image(base + index));
  for (const image of background) image.intersect();
  const main = r.image(base + 8, false), viewer = r.image(base + 9, false);
  assert.equal(main.result.src, base + 8); assert.equal(viewer.result.src, base + 9);
  assert.equal(background[3].result.src, undefined);
  main.load(2048); viewer.load(2048);
  assert.equal(main.result.loaded, true); assert.equal(viewer.result.loaded, true);
});

test('a failed background image detaches before the next queued source starts', t => {
  const r = setup(t), images = [0, 1, 2, 3].map(index => r.image(base + index));
  images.forEach(image => image.intersect());
  images[0].fail();
  assert.equal(images[0].result.failed, true); assert.equal(images[0].result.src, undefined);
  assert.equal(images[3].result.src, base + 3);
  const detached = r.events.findIndex(event => event.type === 'detach' && event.src === base + 0);
  const next = r.events.findIndex(event => event.type === 'attach' && event.src === base + 3);
  assert.ok(detached >= 0 && detached < next);
});

test('unmounting an active background image cancels its source before releasing its slot', t => {
  const r = setup(t), images = [0, 1, 2, 3].map(index => r.image(base + index));
  images.forEach(image => image.intersect());
  const old = images[0].image, lateLoad = old.props.onLoad;
  images[0].unmount(); lateLoad(); r.flush();
  assert.equal(old.getAttribute('src'), null); assert.equal(images[3].result.src, base + 3);
  assert.equal(r.events.at(-2).type, 'detach'); assert.equal(r.events.at(-1).src, base + 3);
});

test('unmounting a queued or unobserved image never starts it later', t => {
  const r = setup(t), images = [0, 1, 2, 3, 4].map(index => r.image(base + index));
  images.slice(0, 4).forEach(image => image.intersect());
  const unseenElement = images[4].image;
  const unseenObserver = [...r.observers].find(observer => observer.elements.has(unseenElement));
  images[3].unmount(); images[4].unmount();
  unseenObserver.callback([{target: unseenElement, isIntersecting: true}]); r.flush();
  images[0].load(); images[1].load(); images[2].load();
  assert.equal(r.events.filter(event => event.type === 'attach').length, 3);
});

test('a stalled request fails after 65 seconds and the next request can finish', t => {
  const r = setup(t), active = [0, 1, 2].map(index => r.image(base + index));
  active.forEach(image => image.intersect()); r.advance(r.deadline - 1000);
  const next = r.image(base + 3); next.intersect();
  r.advance(1000);
  assert.ok(active.every(image => image.result.failed)); assert.equal(next.result.src, base + 3);
  next.load(); assert.equal(next.result.loaded, true);
});

test('a queued deadline removes its demand rather than starting an obsolete request', t => {
  const r = setup(t), pool = r.load(MEDIA + 'publicImageDemand.ts').publicImageDemand;
  const releases = [];
  for (let i = 0; i < 3; i++) pool.acquire(release => releases.push(release), () => assert.fail());
  const queued = r.image(base + 4); queued.intersect();
  assert.equal(queued.result.src, undefined); r.advance(r.deadline);
  assert.equal(queued.result.failed, true); releases.forEach(release => release()); r.flush();
  assert.equal(queued.result.src, undefined); assert.equal(r.events.length, 0);
});

test('late events from an earlier A cannot settle a new A after A -> B -> A', t => {
  const r = setup(t), image = r.image(base + 0, false), firstA = image.result;
  image.update({source: base + 1, defer: false});
  image.update({source: base + 0, defer: false});
  firstA.onLoad(); firstA.onError(); r.flush();
  assert.equal(image.result.loading, true); assert.equal(image.result.failed, false);
  image.load(); assert.equal(image.result.loaded, true);
});

test('explicit retry preserves the exact URL and rejects an old element error', t => {
  const r = setup(t), image = r.image(base + '0?variant=card'), oldError = image.result.onError;
  image.intersect(); image.fail();
  const previousKey = image.result.key;
  image.result.retry(); r.flush(); image.intersect();
  assert.notEqual(image.result.key, previousKey); assert.equal(image.result.src, base + '0?variant=card');
  image.load(); oldError(); r.flush();
  assert.equal(image.result.loaded, true); assert.equal(image.result.failed, false);
});

test('effect replay restores only the newly granted foreground source', t => {
  const r = setup(t), image = r.image(base + 0, false);
  image.replayEffects();
  assert.equal(image.image.getAttribute('src'), base + 0);
  image.load(); assert.equal(image.result.loaded, true);
});

test('effect replay releases and reacquires a background slot without leaving a blank image', t => {
  const r = setup(t), image = r.image(base + 0);
  image.intersect(); image.replayEffects();
  assert.equal(image.image.getAttribute('src'), base + 0);
  image.load(); assert.equal(image.result.loaded, true);
});

test('a stale permitted ticket cannot bypass a full queue or settle its replacement after effect replay', t => {
  const r = setup(t), images = [0, 1, 2, 3].map(index => r.image(base + index));
  images.forEach(image => image.intersect());
  const staleLoad = images[0].result.onLoad, staleError = images[0].result.onError;
  images[0].replayEffects(); images[0].rerender();
  assert.equal(images[0].result.src, undefined);
  assert.equal(images[0].image.getAttribute('src'), null);
  assert.equal(images[3].result.src, base + 3);
  images[1].load(); assert.equal(images[0].result.src, base + 0);
  staleLoad(); staleError(); r.flush();
  assert.equal(images[0].result.loading, true); assert.equal(images[0].result.failed, false);
  images[0].load(); assert.equal(images[0].result.loaded, true);
});

test('failed thumbnail becomes a real image after its own main image succeeds', t => {
  const r = setup(t), props = {photo: photo(1), index: 1, count: 10, selected: false, mainImageReady: false, onSelect: () => {}};
  const thumbnail = r.thumbnail(props); thumbnail.intersect();
  assert.equal(thumbnail.image.getAttribute('src'), base + '1?variant=thumbnail');
  thumbnail.fail();
  assert.match(thumbnail.result.props['aria-label'], /Show image 2 of 10.*Retry image/);
  const failedKey = thumbnail.image.key;
  thumbnail.update({...props, selected: true, mainImageReady: true});
  assert.notEqual(thumbnail.image.key, failedKey);
  thumbnail.intersect(); thumbnail.load();
  assert.equal(thumbnail.result.props['aria-pressed'], true);
  assert.equal(r.findElements(thumbnail.result, 'span').length, 0);
  assert.doesNotMatch(thumbnail.image.props.className, /invisible/);
});

test('main-success recovery retries once per source; repeated failure remains explicitly retryable', t => {
  const r = setup(t); let selected = 0;
  const props = {photo: photo(2), index: 2, count: 10, selected: false, mainImageReady: true, onSelect: () => selected++};
  const thumbnail = r.thumbnail(props); thumbnail.intersect(); thumbnail.fail();
  thumbnail.intersect(); thumbnail.fail();
  const twiceFailed = thumbnail.image.key, requests = r.events.filter(event => event.type === 'attach').length;
  for (let i = 0; i < 5; i++) thumbnail.rerender();
  thumbnail.update({...props, mainImageReady: false}); thumbnail.update(props);
  assert.equal(thumbnail.image.key, twiceFailed);
  assert.equal(r.events.filter(event => event.type === 'attach').length, requests);
  assert.match(thumbnail.result.props['aria-label'], /Retry image/);
  thumbnail.result.props.onClick(); r.flush(); thumbnail.intersect(); thumbnail.load();
  assert.equal(selected, 1); assert.doesNotMatch(thumbnail.image.props.className, /invisible/);
});

test('a distinct legacy thumbnail URL is not recovered using another main URL', t => {
  const r = setup(t), thumbnail = r.thumbnail({photo: {...photo(0), thumbnailSrc: 'https://legacy.invalid/small.jpg'}, mainImageReady: true});
  thumbnail.intersect(); const key = thumbnail.image.key; thumbnail.fail();
  assert.equal(thumbnail.image.key, key); assert.match(thumbnail.result.props['aria-label'], /Retry image/);
  assert.equal(r.events.filter(event => event.type === 'attach').length, 1);
});

test('all ten thumbnail controls stay selectable and load as their strip positions become visible', t => {
  const r = setup(t), selected = [];
  const thumbnails = Array.from({length: 10}, (_, index) => r.thumbnail({photo: photo(index), index, onSelect: () => selected.push(index)}));
  for (let index = 0; index < 10; index++) {
    const thumbnail = thumbnails[index];
    assert.equal(thumbnail.image.getAttribute('src'), null);
    thumbnail.result.props.onClick(); r.flush(); thumbnail.intersect(); thumbnail.load();
    assert.equal(thumbnail.image.getAttribute('src'), base + index + '?variant=thumbnail');
    assert.equal(r.findElements(thumbnail.result, 'button').length, 1);
  }
  assert.deepEqual(selected, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.ok(thumbnails.every(thumbnail => !thumbnail.image.props.className.includes('invisible')));
});

test('thumbnail failure and retry labels use the existing Estonian image translations', t => {
  const r = setup(t, 'et'), thumbnail = r.thumbnail({index: 4});
  thumbnail.intersect(); thumbnail.fail();
  assert.equal(thumbnail.result.props['aria-label'], 'Näita pilti 5 10-st. Lae pilt uuesti');
  const text = r.findElements(thumbnail.result, 'span').map(element => typeof element.props.children === 'string' ? element.props.children : '').join(' ');
  assert.match(text, /Lae pilt uuesti/); assert.doesNotMatch(text, /Retry image/);
});

test('switching a thumbnail source resets recovery and ignores the old failed element', t => {
  const r = setup(t), thumbnail = r.thumbnail(); thumbnail.intersect();
  const oldError = thumbnail.image.props.onError;
  thumbnail.update({photo: photo(3), index: 3, count: 10, selected: true, mainImageReady: false, onSelect: () => {}});
  thumbnail.intersect(); oldError(); r.flush(); thumbnail.load();
  assert.equal(thumbnail.image.getAttribute('src'), base + '3?variant=thumbnail');
  assert.doesNotMatch(thumbnail.result.props['aria-label'], /Retry image/);
  assert.doesNotMatch(thumbnail.image.props.className, /invisible/);
});
