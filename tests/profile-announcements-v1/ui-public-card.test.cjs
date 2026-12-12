'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, language} = require('../helpers/jobs-public-loader.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const I = '22222222-2222-4222-8222-222222222222', P = '33333333-3333-4333-8333-333333333333', A = '44444444-4444-4444-8444-444444444444';

test('one public announcement card renders real text, publication time and thumbnail gallery with authorized image variants', () => {
  let gallery;
  const load = loader({
    'src/shared/i18n/V2LanguageProvider.tsx': language('et'),
    'src/shared/media/PublicPhotoGallery.tsx': {__esModule: true, default: props => {gallery = props;return React.createElement('div', {'data-gallery': true});}},
    'src/shared/profile-media/ProfileAvatar.tsx': {__esModule: true, default: () => React.createElement('span')},
  });
  const Card = load('src/features/profile-announcements/components/PublicAnnouncementCard.tsx').default;
  const html = renderToStaticMarkup(React.createElement(Card, {announcement: {id: P, identityId: I, text: 'Uus info\nTeine rida',
    firstPublishedAt: '2026-12-12T10:00:00Z', updatedAt: '2026-12-12T11:00:00Z', photos: [{id: A, width: 100, height: 75}]},
    author: {displayName: 'Taivo Garaaz', slug: 'taivo-garaaz', avatarUrl: null}}));
  assert.match(html, /Uus info\nTeine rida/);assert.match(html, /dateTime="2026-12-12T10:00:00Z"/);
  assert.match(html, /href="\/v2\/profile\/taivo-garaaz"/);
  const url = '/api/v2/announcements/media/' + P + '/' + A;
  assert.equal(gallery.layout, 'thumbnails');
  assert.deepEqual(gallery.photos, [{id: A, src: url + '?variant=card', thumbnailSrc: url + '?variant=thumbnail', fullSrc: url}]);
  assert.doesNotMatch(html, /Kustuta|Muuda|Mustand|blob:/);
});

test('a text-only public announcement does not render an empty photo placeholder', () => {
  let galleries = 0;
  const load = loader({'src/shared/i18n/V2LanguageProvider.tsx': language('en'),
    'src/shared/media/PublicPhotoGallery.tsx': {__esModule: true, default: () => {galleries++;return null;}},
    'src/shared/profile-media/ProfileAvatar.tsx': {__esModule: true, default: () => null}});
  const Card = load('src/features/profile-announcements/components/PublicAnnouncementCard.tsx').default;
  const html = renderToStaticMarkup(React.createElement(Card, {announcement: {id: P, identityId: I, text: 'Fresh update',
    firstPublishedAt: '2026-12-12T10:00:00Z', updatedAt: '2026-12-12T10:00:00Z', photos: []}, author: {displayName: 'Profile', slug: 'profile', avatarUrl: null}}));
  assert.match(html, /Fresh update/);assert.equal(galleries, 0);
});
