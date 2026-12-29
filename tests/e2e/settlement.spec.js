const { test, expect, openApp } = require('../fixtures/rateio.fixture');
const { addPeople, addNote, addItem } = require('../helpers/rateio-ui');
const { brl } = require('../helpers/currency');

test('fluxo funcional: bloqueios iniciais, notas, rateio, centavos, plano e relatório', async ({ page }) => {
  await openApp(page);
  await expect(page.getByRole('button', { name: 'Adicionar nota' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Salvar item' })).toBeDisabled();
  await addPeople(page, ['Ana', 'Bia', 'Caio']);
  await addNote(page, 'Mercado', 'Ana');
  await addItem(page, 'Compra', '100,00');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('100,00'));
  await expect(page.getByTestId('sharedShare')).toHaveText(/33,33.*33,34/);
  await expect(page.getByTestId('person-summary').filter({ hasText: 'Ana' })).toContainText(brl('66,66'));
  await expect(page.getByTestId('paymentPlan')).toContainText(/Bia paga.*33,33.*Ana/);
  await expect(page.getByTestId('paymentPlan')).toContainText(/Caio paga.*33,33.*Ana/);
  await addNote(page, 'Padaria', 'Bia');
  await addItem(page, 'Doce', '12.90', 'Caio');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('112,90'));
  await expect(page.getByTestId('person-summary').filter({ hasText: 'Caio' })).toContainText(brl('46,23'));
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('printArea')).toBeVisible();
  await expect(page.getByTestId('printArea')).toContainText(brl('112,90'));
  await expect(page.getByTestId('printArea')).toContainText('Doce');
});
