const { test, expect, openApp, seedBasicRateio } = require('../fixtures/rateio.fixture');
const { addPeople, addNote, addItem } = require('../helpers/rateio-ui');
const { brl } = require('../helpers/currency');

test('PWA offline: recarrega shell e dados persistidos', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || testInfo.project.name.includes('mobile'), 'Teste offline dedicado ao Chromium desktop');
  await seedBasicRateio(page);
  await addItem(page, 'Offline', '7,50');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('7,50'));
  await addItem(page, 'Mais um', '2,50');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('10,00'));
  await context.setOffline(false);
});

test('PWA: primeira ativação não recarrega a página durante o uso', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('qa_navigation_count', String(Number(sessionStorage.getItem('qa_navigation_count') || 0)+1));
  });
  await openApp(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await addPeople(page, ['Ana']);
  await addNote(page, 'Mercado', 'Ana');
  await addItem(page, 'Compra', '1,00');
  expect(await page.evaluate(() => Number(sessionStorage.getItem('qa_navigation_count')))).toBe(1);
});
