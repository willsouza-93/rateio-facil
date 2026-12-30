const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { responsiveness: scenario } = require('../fixtures/e2e/data/responsiveness.data');
const { fitsViewport } = require('../support/browser');

test('responsividade: sem overflow horizontal, inclusive tutorial e textos longos', async ({ seededRateio: rateio, page }) => {
  await rateio.items.add(scenario.item);

  for (const viewport of scenario.viewports) {
    await page.setViewportSize(viewport);
    await expect.poll(() => fitsViewport(page)).toBe(true);
  }

  await page.setViewportSize(scenario.tutorialViewport);
  await rateio.openTutorial();
  const bounds = await rateio.people.dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(scenario.tutorialViewport.width);
});
