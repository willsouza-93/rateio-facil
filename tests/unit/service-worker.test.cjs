const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createServiceWorkerHarness } = require('../support/service-worker-harness.cjs');
const { harnessConfig, precache, activation, fallback, ignoredRequests } = require('../fixtures/unit/service-worker.cjs');

test('SW: pre-cache inclui scripts novos e manifest', async () => {
  const harness = createServiceWorkerHarness(harnessConfig);
  await harness.dispatch('install');
  for (const asset of precache) {
    assert.ok(harness.precached.includes(asset));
  }
});

test('SW: limpa apenas caches do Rateio e aguarda clients.claim', async () => {
  const harness = createServiceWorkerHarness(harnessConfig);
  await harness.dispatch('activate');
  assert.deepEqual(harness.deleted, activation.expectedDeleted);
  assert.equal(harness.claimed(), true);
  await harness.dispatch('message', activation.message);
  assert.equal(harness.skipped(), true);
});

test('SW: fallback HTML só para navegação; recurso ausente não recebe HTML', async () => {
  const harness = createServiceWorkerHarness(harnessConfig);
  const response = await harness.dispatch('fetch', { request: fallback.navigation });
  assert.equal(await response.text(), fallback.expected.shell);
  const script = await harness.dispatch('fetch', { request: fallback.script });
  assert.equal(script.type, fallback.expected.scriptType);
  assert.equal(harness.dispatch('fetch', { request: fallback.missing }), undefined);
});

test('SW: ignora requests externas e método POST', () => {
  const harness = createServiceWorkerHarness(harnessConfig);
  for (const request of ignoredRequests) {
    assert.equal(harness.dispatch('fetch', { request }), undefined);
  }
});
