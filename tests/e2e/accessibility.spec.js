const { test, expect, openApp } = require('../fixtures/rateio.fixture');
const { peopleDialog } = require('../helpers/rateio-ui');

test('acessibilidade: diálogo nomeado, foco inicial, Tab, Escape e retorno de foco', async ({ page }) => {
  await openApp(page);
  const button = page.getByRole('button', { name: 'Gerenciar pessoas' });
  await button.click();
  const field = peopleDialog(page).getByRole('textbox', { name: 'Nome da pessoa' });
  await expect(field).toBeFocused();
  await peopleDialog(page).getByRole('button', { name: 'Adicionar pessoa' }).focus();
  await page.keyboard.press('Tab');
  await expect(peopleDialog(page).getByRole('button', { name: 'Fechar' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(peopleDialog(page).getByRole('button', { name: 'Adicionar pessoa' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(peopleDialog(page)).toBeHidden();
  await expect(button).toBeFocused();
  await page.getByRole('button', { name: 'Ver tutorial' }).click();
  await expect(page.getByRole('dialog', { name: 'Gerenciar pessoas' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Ver tutorial' })).toBeFocused();
});
