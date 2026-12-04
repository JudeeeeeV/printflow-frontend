const assert = require('node:assert/strict');
const { test } = require('node:test');
const { hookFixture, text } = require('./shop-settings-fixture.cjs');

function dashboard(shop) {
  const calls = [];
  const fixture = hookFixture('pages/ShopDashboard/ShopDashboard.tsx', 'ShopDashboard', {
    '../../hooks/useLiveResource': { useLiveResource: () => ({
      data: shop,
      refresh: async () => { shop.verification_status = 'PENDING_REVIEW'; },
    }) },
    '../../services/shopService': { shopService: {
      uploadGcashQr: async file => { calls.push(file.name); },
      verifyPermit: async file => { calls.push(file.name); },
    } },
    '../../components/dashboard/LiveShopQueue': { LiveShopQueue: 'live-queue' },
    '../../components/dashboard/skeletons/DashboardSkeleton': {},
    '../../components/dashboard/useLiveQueueLayout': {},
  });
  return { ...fixture, calls };
}

test('a rejected shop sees the reviewer reason and can resubmit through the dashboard', async () => {
  const reason = 'The permit name and shop name differ.';
  const view = dashboard({ verification_status: 'REJECTED', verification_rejection_reason: reason });
  assert.match(text(view.find(node => node.props?.role === 'status')), /Application rejected/);
  assert.ok(text(view.tree()).includes(reason));
  assert.equal(view.button('Resubmit for Verification').props.disabled, true);

  for (const [label, name] of [['Business permit', 'permit.pdf'], ['GCash QR code', 'qr.png']]) {
    const input = view.find(node => node.type === 'label' && text(node) === label).props.children[1];
    input.props.onChange({ target: { files: [{ name }] } });
  }
  view.render();
  assert.equal(view.button('Resubmit for Verification').props.disabled, false);
  view.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  await view.flush();
  assert.deepEqual(view.calls, ['qr.png', 'permit.pdf']);
  assert.match(text(view.tree()), /Verification Under Review/);
  assert.ok(!text(view.tree()).includes(reason));
});

test('previously rejected shops see resubmission guidance without a reason', () => {
  const view = dashboard({ verification_status: 'REJECTED' });
  assert.match(text(view.tree()), /Application rejected/);
  assert.ok(view.button('Resubmit for Verification'));
  assert.doesNotMatch(text(view.tree()), /Reason from the reviewer/);
});
