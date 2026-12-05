'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {frontendRuntime} = require('../public-media-loading-v1/frontend-runtime.cjs');
const MEDIA = 'src/shared/media/';
const base = '/api/v2/service-media/11111111-1111-4111-8111-111111111111/';

function setup(t) {
  const runtime = frontendRuntime();
  t.after(() => runtime.dispose());
  const {usePublicImage, PUBLIC_IMAGE_DEADLINE_MS} = runtime.load(MEDIA + 'usePublicImage.ts');
  return {...runtime, deadline: PUBLIC_IMAGE_DEADLINE_MS,
    image: source => runtime.mount(props => usePublicImage(props.source, true), {source}),
  };
}
function observerFor(runtime, image) {
  const observer = [...runtime.observers].find(value => value.elements.has(image.image));
  assert.ok(observer, 'unsettled deferred image keeps its own observer');
  return observer;
}
function holdAllSlots(runtime) {
  const {publicImageDemand} = runtime.load(MEDIA + 'publicImageDemand.ts'), releases = [];
  for (let index = 0; index < 3; index++) publicImageDemand.acquire(release => releases.push(release), () => assert.fail('unexpected queue rejection'));
  return releases;
}
const attachments = (runtime, source) => runtime.events.filter(event => event.type === 'attach' && event.src === source);

test('scrolling away removes waiting cards before a newly visible card takes the next slot', t => {
  const r = setup(t), images = Array.from({length: 6}, (_, index) => r.image(base + index));
  images.slice(0, 5).forEach(image => image.intersect());
  images.slice(0, 5).forEach(image => image.intersect(false));
  images[5].intersect();
  assert.equal(images[5].result.src, undefined);
  images[0].load();
  assert.equal(images[5].result.src, base + 5);
  assert.equal(images[3].result.src, undefined); assert.equal(images[4].result.src, undefined);
  assert.equal(images[3].result.failed, false); assert.equal(images[4].result.failed, false);
  assert.deepEqual(r.events.filter(event => event.type === 'attach').map(event => event.src), [base + 0, base + 1, base + 2, base + 5]);
  assert.equal(images.filter(image => image.result.src && !image.result.loaded).length, 3);
});

test('a paused waiting card has no deadline failure and rejoins with the same source', t => {
  const r = setup(t), releases = holdAllSlots(r), source = base + '3?variant=card', image = r.image(source);
  image.intersect(); image.intersect(false);
  r.advance(r.deadline * 2);
  assert.equal(image.result.failed, false); assert.equal(image.result.src, undefined);
  image.intersect(); releases[0](); r.flush();
  assert.equal(image.result.src, source); image.load();
  releases[1](); releases[2](); r.flush();
  r.advance(r.deadline * 2);
  assert.equal(image.result.loaded, true); assert.equal(image.result.failed, false);
  assert.equal(attachments(r, source).length, 1);
});

test('fast and batched exit reentry keep one waiting demand and one image request', t => {
  const r = setup(t), releases = holdAllSlots(r), source = base + 3, image = r.image(source);
  image.intersect();
  for (let index = 0; index < 3; index++) { image.intersect(false); image.intersect(); }
  const observer = observerFor(r, image);
  observer.callback([{target: image.image, isIntersecting: false}]);
  observer.callback([{target: image.image, isIntersecting: true}]);
  r.flush();
  releases[0](); r.flush();
  assert.equal(image.result.src, source); image.load();
  releases[1](); releases[2](); r.flush();
  assert.equal(attachments(r, source).length, 1);
  assert.equal(image.result.loaded, true); assert.equal(image.result.failed, false);
});

test('an active read finishes offscreen and a loaded image is retained without another request', t => {
  const r = setup(t), images = Array.from({length: 4}, (_, index) => r.image(base + index));
  images.forEach(image => image.intersect());
  images[0].intersect(false);
  assert.equal(images[0].result.src, base + 0); assert.equal(images[0].result.loading, true);
  assert.equal(images[3].result.src, undefined);
  assert.equal(r.events.filter(event => event.type === 'detach').length, 0);
  images[0].load();
  assert.equal(images[3].result.src, base + 3);
  images[0].intersect(false); images[0].intersect(); images[0].load();
  assert.equal(images[0].result.loaded, true); assert.equal(images[0].result.src, base + 0);
  assert.equal(attachments(r, base + 0).length, 1);
  assert.ok(![...r.observers].some(observer => observer.elements.has(images[0].image)));
  assert.equal(images.filter(image => image.result.src && !image.result.loaded).length, 3);
});

test('source replacement and unmount retire waiting observers and ignore their late events', t => {
  const r = setup(t), releases = holdAllSlots(r), image = r.image(base + 3);
  image.intersect();
  const before = {observer: observerFor(r, image), element: image.image, load: image.result.onLoad};
  image.update({source: base + 4});
  before.observer.callback([{target: before.element, isIntersecting: true}]); before.load(); r.flush();
  assert.equal(image.result.src, undefined); image.intersect();
  const replaced = {observer: observerFor(r, image), element: image.image, error: image.result.onError};
  image.unmount();
  replaced.observer.callback([{target: replaced.element, isIntersecting: true}]); replaced.error(); r.flush();
  releases.forEach(release => release()); r.flush(); r.advance(r.deadline * 2);
  assert.equal(r.events.filter(event => event.type === 'attach').length, 0);
  assert.equal(r.observers.size, 0);
});

test('effect replay can pause a replacement waiting ticket and later load it once', t => {
  const r = setup(t), images = Array.from({length: 5}, (_, index) => r.image(base + index));
  images.slice(0, 4).forEach(image => image.intersect());
  const staleLoad = images[0].result.onLoad, staleError = images[0].result.onError;
  images[0].replayEffects();
  assert.equal(images[0].image.getAttribute('src'), null);
  images[0].rerender();
  assert.equal(images[0].result.src, undefined); assert.equal(images[3].result.src, base + 3);
  images[0].intersect(false); images[4].intersect(); images[1].load();
  assert.equal(images[4].result.src, base + 4); assert.equal(images[0].result.src, undefined);
  images[0].intersect(); images[2].load();
  assert.equal(images[0].result.src, base + 0);
  staleLoad(); staleError(); r.flush();
  assert.equal(images[0].result.loading, true); assert.equal(images[0].result.failed, false);
  images[0].load();
  assert.equal(images[0].result.loaded, true);
  assert.equal(attachments(r, base + 0).length, 2, 'one original grant and one post-replay read');
  assert.ok(images.filter(image => image.result.src && !image.result.loaded).length <= 3);
});

test('a slot granted after an exit callback cannot attach a paused source before cleanup', t => {
  const r = setup(t), images = Array.from({length: 5}, (_, index) => r.image(base + index));
  images.slice(0, 4).forEach(image => image.intersect());
  const observer = observerFor(r, images[3]);
  observer.callback([{target: images[3].image, isIntersecting: false}]);
  // Release a slot before React has committed the observer's pending state.
  images[0].image.complete = true; images[0].image.naturalWidth = 256;
  images[0].result.onLoad(); r.flush();
  assert.equal(images[3].result.src, undefined); assert.equal(attachments(r, base + 3).length, 0);
  images[4].intersect(); assert.equal(images[4].result.src, base + 4);
  images[3].intersect(); images[4].load();
  assert.equal(images[3].result.src, base + 3); images[3].load();
  assert.equal(images[3].result.loaded, true); assert.equal(attachments(r, base + 3).length, 1);
});
