const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { settlement: scenario } = require('../fixtures/e2e/data/expenses.data');
const { brl } = require('../helpers/currency');

test('fluxo funcional: bloqueios iniciais, notas, rateio, centavos, plano e relatório', async ({ rateio, page }) => {
  await rateio.open();
  await expect(rateio.notes.addButton).toBeDisabled();
  await expect(rateio.items.saveButton).toBeDisabled();

  await rateio.people.addMany(scenario.people);
  await rateio.notes.add(scenario.note);
  await rateio.items.add(scenario.shared);

  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.sharedTotal));
  await expect(rateio.summary.sharedShare).toHaveText(scenario.expected.shareRange);
  await expect(rateio.summary.person(scenario.note.payer)).toContainText(brl(scenario.expected.anaCredit));
  await expect(rateio.summary.paymentPlan).toContainText(scenario.expected.biaPayment);
  await expect(rateio.summary.paymentPlan).toContainText(scenario.expected.caioPayment);

  await rateio.notes.add(scenario.secondNote);
  await rateio.items.add(scenario.personal);

  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
  await expect(rateio.summary.person(scenario.personal.owner)).toContainText(brl(scenario.expected.caioShare));

  await page.emulateMedia({ media: 'print' });
  await expect(rateio.summary.report).toBeVisible();
  await expect(rateio.summary.report).toContainText(brl(scenario.expected.total));
  await expect(rateio.summary.report).toContainText(scenario.personal.name);
});
