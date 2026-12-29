const { test, expect } = require('../fixtures/rateio.fixture');
const { addItem } = require('../helpers/rateio-ui');
const { waitForSettled, acceptDialog } = require('../helpers/interactions');
const { brl } = require('../helpers/currency');

test('editar nota sem perder foco, manter pagador escolhido, excluir e resetar', async ({ seededPage: page }) => {
  await addItem(page, 'Compra', '12,50');
  await page.getByTestId('note-row').getByRole('button', { name: 'Editar' }).click();
  const edit = page.getByTestId('note-edit');
  const field = edit.getByRole('textbox', { name: 'Nome da nota' });
  await field.fill('');
  await field.pressSequentially('Novo mercado');
  await expect(field).toBeFocused();
  await edit.getByRole('combobox', { name: 'Pagador' }).selectOption('Bia');
  await edit.getByRole('button', { name: 'Salvar' }).click();
  await waitForSettled(page);
  await expect(page.getByTestId('note-row')).toContainText('Novo mercado');
  await expect(page.getByTestId('note-row')).toContainText('Bia');
  await page.getByRole('combobox', { name: 'Quem pagou essa nota?' }).selectOption('Caio');
  await page.getByTestId('details').getByRole('button', { name: 'Retrair' }).click();
  await expect(page.getByRole('combobox', { name: 'Quem pagou essa nota?' })).toHaveValue('Caio');
  await acceptDialog(page, page.getByTestId('note-row').getByRole('button', { name: 'Remover' }));
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('0,00'));
  await expect(page.getByRole('button', { name: 'Salvar item' })).toBeDisabled();
  await acceptDialog(page, page.getByRole('button', { name: 'Limpar tudo' }));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Adicionar nota' })).toBeDisabled();
});
