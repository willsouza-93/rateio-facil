const { test, expect } = require('../fixtures/e2e/rateio.fixture');

test('acessibilidade: diálogo nomeado, foco inicial, Tab, Escape e retorno de foco', async ({ rateio, page }) => {
  await rateio.open();
  await rateio.people.open();
  await expect(rateio.people.name).toBeFocused();

  await rateio.people.addButton.focus();
  await page.keyboard.press('Tab');
  await expect(rateio.people.closeButton).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(rateio.people.addButton).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(rateio.people.dialog).toBeHidden();
  await expect(rateio.people.openButton).toBeFocused();

  await rateio.openTutorial();
  await expect(rateio.people.dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(rateio.tutorialButton).toBeFocused();
});
