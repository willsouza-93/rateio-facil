const { test, expect } = require('../fixtures/rateio.fixture');
const { addItem, itemNameField, itemValueField } = require('../helpers/rateio-ui');
const { waitForSettled, acceptDialog } = require('../helpers/interactions');
const { brl } = require('../helpers/currency');

test('validação idêntica na inclusão e edição, mudança de destino e edição sem perder foco', async ({ seededPage: page }) => {
  await itemNameField(page).fill('Compra');
  for (const invalid of ['abc', '1e3', '-10', '']) {
    await itemValueField(page).fill(invalid);
    await acceptDialog(page, page.getByRole('button', { name: 'Salvar item' }), 'valor válido');
    await expect(page.getByTestId('item-row')).toHaveCount(0);
  }
  await addItem(page, 'Compra', '12.90');
  await page.getByTestId('item-row').getByRole('button', { name: 'Editar' }).click();
  const edit = page.getByTestId('item-edit');
  const field = edit.getByRole('textbox', { name: 'Nome' });
  await field.fill('');
  await field.pressSequentially('Carvão');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Carvão');
  await edit.getByRole('textbox', { name: 'Valor' }).fill('abc');
  await acceptDialog(page, edit.getByRole('button', { name: 'Salvar' }), 'valor válido');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('12,90'));
  await edit.getByRole('textbox', { name: 'Valor' }).fill('15,50');
  await edit.getByRole('combobox', { name: 'Destino' }).selectOption('pessoal');
  await expect(edit.getByRole('combobox', { name: 'Dono' })).toBeEnabled();
  await edit.getByRole('combobox', { name: 'Dono' }).selectOption('Bia');
  await edit.getByRole('button', { name: 'Salvar' }).click();
  await waitForSettled(page);
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('15,50'));
  await expect(page.getByTestId('sharedTotal')).toHaveText(brl('0,00'));
  await expect(page.getByTestId('item-row')).toContainText('Carvão');
  await expect(page.getByTestId('item-row')).toContainText('Bia');
});
