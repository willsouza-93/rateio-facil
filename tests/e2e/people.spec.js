const { test, expect, openApp } = require('../fixtures/rateio.fixture');
const { addPeople, addNote, addItem, peopleDialog } = require('../helpers/rateio-ui');
const { acceptDialog } = require('../helpers/interactions');
const { brl } = require('../helpers/currency');

test('remover participante preserva item compartilhado e remove apenas os pessoais relacionados', async ({ page }) => {
  // Bia is first, the old default owner for every shared item.
  await openApp(page);
  await addPeople(page, ['Bia', 'Ana', 'Caio']);
  await addNote(page, 'Mercado', 'Ana');
  await addItem(page, 'Compartilhado', '20');
  await addItem(page, 'Pessoal', '5', 'Bia');
  await page.getByRole('button', { name: 'Gerenciar pessoas' }).click();
  await acceptDialog(page, page.getByTestId('person-row').filter({ hasText: 'Bia' }).getByRole('button', { name: 'Remover' }));
  await peopleDialog(page).getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByTestId('itemsList')).toContainText('Compartilhado');
  await expect(page.getByTestId('item-row')).toHaveCount(1);
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('20,00'));
  await page.reload();
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('20,00'));
});
