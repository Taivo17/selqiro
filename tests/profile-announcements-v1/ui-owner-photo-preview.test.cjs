'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {clientHookHarness} = require('../publication-followup-v1/client-hook-harness.cjs');
const {loader, language, deferred} = require('../helpers/jobs-public-loader.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const P = '33333333-3333-4333-8333-333333333333', A = '44444444-4444-4444-8444-444444444444';
const photo = {id: A, file: null, status: 'ready', width: 100, height: 75};
const actor = abort => ({expectedUserId: U, expectedIdentityId: I, accessToken: 'captured.synthetic.token', generation: 1, signal: abort.signal});

test('owner-photo failure displays explicit retry; retry succeeds and aborted or stale reads display neither errors nor blob URLs', async () => {
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL, created = [], revoked = [];
  URL.createObjectURL = blob => {assert.ok(blob instanceof Blob);const url = 'blob:announcement-preview-' + created.length;created.push(url);return url;};
  URL.revokeObjectURL = url => {revoked.push(url);};
  let calls = 0, closed = false;
  const abort = new AbortController(), who = actor(abort);
  const h = clientHookHarness({'src/features/profile-announcements/api/announcementClient.ts': {announcementClient: {
    async ownerPhoto(received, announcementId, assetId) {
      calls++;assert.equal(received, who);assert.equal(announcementId, P);assert.equal(assetId, A);
      if (calls === 1) throw new Error('private response must not be shown');
      return new Blob(['verified server image'], {type: 'image/webp'});
    },
  }}});
  try {
    const {useAnnouncementPhotoPreview} = h.load('src/features/profile-announcements/model/useAnnouncementPhotoPreview.ts');
    h.mount(() => useAnnouncementPhotoPreview(photo, P, who));await h.flush();
    assert.equal(h.current.status, 'error');assert.equal(h.current.url, null);assert.equal(calls, 1);
    const renderLoad = loader({
      'src/shared/i18n/V2LanguageProvider.tsx': language('et'),
      'src/features/profile-announcements/model/useAnnouncementPhotoPreview.ts': {useAnnouncementPhotoPreview: () => h.current},
    });
    const Preview = renderLoad('src/features/profile-announcements/components/AnnouncementPhotoPreview.tsx').default;
    const html = renderToStaticMarkup(React.createElement(Preview, {photo, announcementId: P, actor: who, alt: 'Teate pilt 1'}));
    assert.match(html, /Pildi eelvaadet ei õnnestunud laadida/);assert.match(html, /<button[^>]*>Proovi uuesti<\/button>/);
    assert.doesNotMatch(html, /private response/);
    h.current.retry();await h.flush();assert.equal(calls, 2);assert.equal(h.current.status, 'ready');assert.equal(h.current.url, created[0]);
    h.close();closed = true;assert.deepEqual(revoked, created);

    for (const outcome of ['success', 'failure']) {
      const late = deferred(), ownerAbort = new AbortController(), owner = actor(ownerAbort), before = created.length;
      const pending = clientHookHarness({'src/features/profile-announcements/api/announcementClient.ts': {announcementClient: {ownerPhoto: () => late.promise}}});
      try {
        const hook = pending.load('src/features/profile-announcements/model/useAnnouncementPhotoPreview.ts').useAnnouncementPhotoPreview;
        pending.mount(() => hook(photo, P, owner));await pending.flush();assert.equal(pending.current.status, 'loading');
        ownerAbort.abort();
        if (outcome === 'success') late.resolve(new Blob(['late image'], {type: 'image/webp'}));
        else late.reject(new Error('aborted owner read'));
        await pending.flush();assert.equal(pending.current.status, 'loading');assert.equal(pending.current.url, null);assert.equal(created.length, before);
      } finally {pending.close();}
    }
  } finally {if (!closed) h.close();URL.createObjectURL = create;URL.revokeObjectURL = revoke;}
});
