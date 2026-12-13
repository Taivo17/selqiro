'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {hookHarness, nodes} = require('../discovery-location-v1/frontend-hook-harness.cjs');
const removal = {isBlocking: () => false, request() {}};
const common = {
  'src/features/my-area-management/components/OwnerCollectionRemoval.tsx': {default: 'owner-removal', __esModule: true},
  'next/link': {default: 'link', __esModule: true},
  'src/shared/i18n/V2LanguageProvider.tsx': {useV2Translation: () => ({language: 'et', t: (key, values) => key + (values?.count === undefined ? '' : ':' + values.count)})},
};
const byType = (h, type) => nodes(h.current, node => node.type === type);
const toggle = h => nodes(h.current, node => node.type === 'button' && Object.hasOwn(node.props, 'aria-expanded'))[0];
const serviceRows = n => Array.from({length: n}, (_, i) => ({service: {id: 'service-' + i}}));
const jobs = n => Array.from({length: n}, (_, i) => ({job_id: 'job-' + i, status: 'draft', content: {title: 'Work ' + i, employmentType: 'task'}, active_until: null}));

test('services initially show five, expand only the loaded page and retain honest total and bounded load-more', () => {
  let loads = 0;
  const owner = {removal, scopeKey: 'actor:1', actor: {}, context: {anonymous: false}, loadMore: () => {loads += 1;},
    state: {items: serviceRows(50), total: '83', next: 50, loading: false, moreLoading: false, error: false, notice: null}};
  const h = hookHarness({...common,
    'src/features/service-editor/model/useMyServicePublications.ts': {useMyServicePublications: () => owner},
    'src/features/my-area/model/useListingActivityClock.ts': {useListingActivityClock: () => 0},
    'src/features/service-editor/components/MyAreaServiceRow.tsx': {default: 'service-row', __esModule: true},
  });
  try {
    const Section = h.load('src/features/service-editor/components/MyAreaServicesSection.tsx').default;
    h.mount(Section);
    assert.equal(byType(h, 'service-row').length, 5);
    assert.equal(toggle(h).props.children, 'viewAllCount:83');
    assert.equal(nodes(h.current, n => n.type === 'button' && n.props.children === 'loadMore').length, 0);
    toggle(h).props.onClick(); h.rerender();
    assert.equal(byType(h, 'service-row').length, 50);
    assert.equal(loads, 0, 'expanding does not issue another server page request');
    const more = nodes(h.current, n => n.type === 'button' && n.props.children === 'loadMore')[0];
    assert.ok(more); more.props.onClick(); assert.equal(loads, 1);
    owner.scopeKey = 'actor:2'; owner.state.items = serviceRows(8); owner.state.total = '8'; owner.state.next = null; h.rerender();
    assert.equal(byType(h, 'service-row').length, 5, 'new active profile starts compact');
    assert.equal(toggle(h).props['aria-expanded'], false);
  } finally {h.close();}
});

test('jobs use an uncounted view-all label, hide page controls until expanded and collapse later pages to the first page', () => {
  let resets = 0, nexts = 0;
  const first = {items: jobs(24), has_more: true, read_at: '2026-12-13T10:00:00Z'};
  const result = {removal, scopeKey: 'actor:1', loading: false, error: false, canPrevious: false, page: first,
    previous() {}, next() {nexts += 1;}, reset() {resets += 1; result.page = first; result.canPrevious = false;}};
  const h = hookHarness({...common,
    'src/features/jobs/model/useOwnerJobs.ts': {useOwnerJobs: () => result},
    'src/features/jobs/components/JobPagination.tsx': {default: 'job-pagination', __esModule: true},
  });
  try {
    const Section = h.load('src/features/jobs/components/MyJobsSection.tsx').default;
    const props = {identity: {type: 'private'}, actor: {}, loading: false, error: null};
    h.mount(() => Section(props));
    assert.equal(byType(h, 'article').length, 5);
    assert.equal(toggle(h).props.children, 'viewAll');
    assert.equal(byType(h, 'job-pagination').length, 0);
    toggle(h).props.onClick(); h.rerender();
    assert.equal(byType(h, 'article').length, 24);
    assert.equal(nexts, 0);
    const pagination = byType(h, 'job-pagination')[0]; assert.ok(pagination); pagination.props.next(); assert.equal(nexts, 1);
    result.page = {...first, items: jobs(7), has_more: false}; result.canPrevious = true; h.rerender();
    toggle(h).props.onClick(); h.rerender();
    assert.equal(resets, 1); assert.equal(byType(h, 'article').length, 5); assert.equal(byType(h, 'job-pagination').length, 0);
    toggle(h).props.onClick(); h.rerender();
    result.scopeKey = 'actor:2'; h.rerender();
    assert.equal(toggle(h).props['aria-expanded'], false); assert.equal(byType(h, 'article').length, 5);
  } finally {h.close();}
});

test('a short job collection does not offer a redundant view-all toggle', () => {
  const h = hookHarness({...common,
    'src/features/jobs/model/useOwnerJobs.ts': {useOwnerJobs: () => ({removal, scopeKey: 'actor:1', loading: false, error: false, canPrevious: false, page: {items: jobs(4), has_more: false}})},
    'src/features/jobs/components/JobPagination.tsx': {default: 'job-pagination', __esModule: true},
  });
  try {
    const Section = h.load('src/features/jobs/components/MyJobsSection.tsx').default;
    h.mount(() => Section({identity: {type: 'private'}, actor: {}, loading: false, error: null}));
    assert.equal(byType(h, 'article').length, 4); assert.equal(toggle(h), undefined); assert.equal(byType(h, 'job-pagination').length, 0);
  } finally {h.close();}
});
