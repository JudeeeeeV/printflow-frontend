const assert = require('node:assert/strict');
const { test } = require('node:test');
const { hookFixture, text, deferred } = require('./shop-settings-fixture.cjs');
const ranges = require('../src/pages/ShopAnalyticsPage/analyticsRange.ts');

test('presets use the Manila calendar and weeks start on Monday', () => {
  // It is already Monday, January 4 in Manila.
  const now = new Date('2027-01-03T16:00:00Z');
  for (const [preset, from] of Object.entries({
    TODAY: '2027-01-04', WEEK: '2027-01-04', MONTH: '2027-01-01', YEAR: '2027-01-01',
  })) {
    assert.deepEqual(ranges.presetRange(preset, now), { dateFrom: from, dateTo: '2027-01-04' });
  }
  assert.equal(ranges.presetRange('ALL', now), null);
  assert.deepEqual(ranges.presetRange('WEEK', new Date('2027-01-02T16:00:00Z')), {
    dateFrom: '2026-12-28', dateTo: '2027-01-03',
  });
  assert.equal(ranges.customRangeError('2028-02-29', '2028-02-29'), '');
  assert.match(ranges.customRangeError('2027-02-29', '2027-03-01'), /valid/);
  assert.match(ranges.customRangeError('2027-02-10', '2027-02-09'), /on or after/);
});

function analyticsFixture() {
  const calls = [];
  const downloads = [];
  let live;
  const view = hookFixture('pages/ShopAnalyticsPage/ShopAnalyticsPage.tsx', 'ShopAnalyticsPage', {
    '../../services/apiClient': { apiClient(endpoint, options) {
      const reply = deferred();
      calls.push({ endpoint, options, reply });
      return reply.promise;
    } },
    '../../hooks/useDataEvents': { useDataEvents(_events, callback) { live = callback; } },
    './analyticsRange': ranges,
    './AnalyticsSkeleton': { AnalyticsSkeleton: 'analytics-skeleton' },
    '../../components/common/AlertModal': { AlertModal: 'alert-modal' },
    recharts: new Proxy({}, { get: (_, name) => name }),
  }, undefined, {
    window: { setTimeout, clearTimeout },
    AbortController, Blob,
    URL: { createObjectURL: () => 'blob:csv', revokeObjectURL() {} },
    document: { body: { appendChild() {} }, createElement: () => ({
      click() { downloads.push(this.download); }, remove() {},
    }) },
  });
  const click = label => {
    view.button(label).props.onClick();
    view.render();
  };
  const date = (id, value) => {
    view.find(node => node.props?.id === 'analytics-' + id + '-date').props.onChange({ target: { value } });
    view.render();
  };
  return { ...view, calls, downloads, click, date, live: () => live() };
}

const report = revenue => ({
  totalRevenue: revenue, recentOrders: [], printVolumeOverTime: [],
  colorSplit: { color: 0, bw: 0 }, paperSplit: {},
});
const settle = async (view, revenue) => {
  view.calls.at(-1).reply.resolve(report(revenue));
  await view.flush();
};

test('custom edits are inert until Apply, and CSV and live refresh use the applied dates', async () => {
  const view = analyticsFixture();
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(view.calls.at(-1).endpoint, '/analytics');
  await settle(view, 12);
  view.click('Custom');
  view.date('start', '2026-12-05');
  view.date('end', '2026-12-04');
  assert.equal(view.calls.length, 1);
  assert.equal(view.button('Apply').props.disabled, true);
  assert.match(text(view.tree()), /End date must be on or after/);
  view.date('end', '2026-12-05');
  view.click('Apply');
  assert.equal(view.button('Export CSV').props.disabled, true);
  const query = '?dateFrom=2026-12-05&dateTo=2026-12-05';
  assert.equal(view.calls.at(-1).endpoint, '/analytics' + query);
  await settle(view, 36);
  view.date('end', '2026-12-12');
  view.live();
  assert.equal(view.calls.at(-1).endpoint, '/analytics' + query);
  await settle(view, 36);
  view.click('Export CSV');
  assert.equal(view.calls.at(-1).endpoint, '/analytics/export' + query);
  view.calls.at(-1).reply.resolve('Order ID');
  await view.flush();
  assert.deepEqual(view.downloads, ['shop_orders_2026-12-05_to_2026-12-05.csv']);
  view.unmount();
});

test('a stale response cannot replace the latest preset, and failed ranges can be retried', async () => {
  const view = analyticsFixture();
  await new Promise(resolve => setTimeout(resolve, 10));
  await settle(view, 12);
  view.click('Today');
  const old = view.calls.at(-1);
  view.click('This Year');
  assert.ok(old.options.signal.aborted);
  const latest = view.calls.at(-1);
  latest.reply.reject(new Error('Try again later'));
  await view.flush();
  assert.match(text(view.tree()), /Try again later/);
  assert.equal(view.button('Export CSV').props.disabled, true);
  view.click('Retry');
  assert.equal(view.calls.at(-1).endpoint, latest.endpoint);
  await settle(view, 80);
  old.reply.resolve(report(999));
  await view.flush();
  assert.equal(view.find(node => node.props?.title === 'Total Revenue').props.value, '₱80.00');
  view.unmount();
});
