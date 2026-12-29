const { test, expect } = require('../fixtures/rateio.fixture');
const { addItem } = require('../helpers/rateio-ui');

test('responsividade: sem overflow horizontal, inclusive tutorial e textos longos', async ({ seededPage: page }) => {
  await addItem(page, 'X'.repeat(100), '123,45');
  for (const width of [320, 390, 768, 1100, 1101, 1201, 1280, 1440]) {
    await page.setViewportSize({ width, height: 780 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole('button', { name: 'Ver tutorial' }).click();
  const bounds = await page.getByRole('dialog', { name: 'Gerenciar pessoas' }).boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(320);
});
