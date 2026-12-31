const { test, expect, seedRateio } = require('../fixtures/e2e/rateio.fixture');
const { pwa } = require('../fixtures/e2e/data/pwa.data');
const { serviceWorkerReady, hasServiceWorkerController, trackNavigationCount, navigationCount } = require('../support/pwa');
const { brl } = require('../helpers/currency');

test('PWA offline: recarrega shell e dados persistidos', async ({ rateio, page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || testInfo.project.name.includes('mobile'), 'Teste offline dedicado ao Chromium desktop');
  const scenario = pwa.offline;
  await seedRateio(rateio);
  await rateio.items.add(scenario.item);
  await serviceWorkerReady(page);
  await expect.poll(() => hasServiceWorkerController(page)).toBe(true);

  await context.setOffline(true);
  await rateio.reload();
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.initialTotal));
  await rateio.items.add(scenario.extraItem);
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
  await context.setOffline(false);
});

test('PWA: primeira ativação não recarrega a página durante o uso', async ({ rateio, page }) => {
  const scenario = pwa.activation;
  await trackNavigationCount(page);
  await rateio.open();
  await serviceWorkerReady(page);
  await expect.poll(() => hasServiceWorkerController(page)).toBe(true);

  await rateio.people.addMany(scenario.people);
  await rateio.notes.add(scenario.note);
  await rateio.items.add(scenario.item);
  expect(await navigationCount(page)).toBe(scenario.expected.navigationCount);
});
