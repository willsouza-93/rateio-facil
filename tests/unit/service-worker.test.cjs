const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createServiceWorkerHarness } = require('../fixtures/unit/service-worker.cjs');

test('SW: pre-cache inclui scripts novos e manifest', async() => {
  const h = createServiceWorkerHarness(); await h.dispatch('install');
  for (const asset of ['./index.html', './app.js', './rateio-core.js', './manifest.json']) assert.ok(h.precached.includes(asset));
});

test('SW: limpa apenas caches do Rateio e aguarda clients.claim', async() => {
  const h = createServiceWorkerHarness(); await h.dispatch('activate');
  assert.deepEqual(h.deleted, ['rateio-pwa-v9']); assert.equal(h.claimed(), true);
  await h.dispatch('message', { data: { type: 'SKIP_WAITING' } }); assert.equal(h.skipped(), true);
});

test('SW: fallback HTML só para navegação; recurso ausente não recebe HTML', async() => {
  const h = createServiceWorkerHarness();
  const res = await h.dispatch('fetch', { request: { url: 'https://rateio.test/rota', method: 'GET', mode: 'navigate' } });
  assert.equal(await res.text(), 'app shell');
  const script = await h.dispatch('fetch', { request: { url: 'https://rateio.test/app.js', method: 'GET', mode: 'cors' } });
  assert.equal(script.type, 'error');
  assert.equal(h.dispatch('fetch', { request: { url: 'https://rateio.test/missing.js', method: 'GET', mode: 'cors' } }), undefined);
});

test('SW: ignora requests externas e método POST', () => {
  const h = createServiceWorkerHarness();
  for (const request of [{ url: 'https://other.test/', method: 'GET', mode: 'navigate' }, { url: 'https://rateio.test/', method: 'POST', mode: 'navigate' }]) {
    assert.equal(h.dispatch('fetch', { request }), undefined);
  }
});
