const { test, expect, openApp } = require('../fixtures/rateio.fixture');
const { addPeople, addNote, addItem, peopleDialog } = require('../helpers/rateio-ui');
const { waitForSettled } = require('../helpers/interactions');
const { brl } = require('../helpers/currency');

test('nomes com apóstrofos e HTML são texto; editar pessoa preserva foco e vínculos', async ({ page }) => {
  const payload = "D'Ávila <img src=x onerror=alert(1)>";
  await openApp(page);
  page.on('dialog', async dialog => { await dialog.dismiss(); throw Error('Diálogo inesperado: '+dialog.message()) });
  await addPeople(page, [payload, 'Bia']);
  await addNote(page, 'Mercado', payload);
  await addItem(page, 'Compra', '10');
  await page.getByRole('button', { name: 'Gerenciar pessoas' }).click();
  const row = page.getByTestId('person-row').filter({ hasText: payload });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Editar' }).click();
  const field = page.getByTestId('person-edit').getByRole('textbox', { name: 'Nome da pessoa' });
  await field.fill('');
  await field.pressSequentially("D'Ávila");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("D'Ávila");
  await page.getByTestId('person-edit').getByRole('button', { name: 'Salvar' }).click();
  await waitForSettled(page);
  await peopleDialog(page).getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByTestId('notesList')).toContainText("D'Ávila");
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('10,00'));
  await expect(page.getByTestId('itemsList').getByRole('img')).toHaveCount(0);
});
