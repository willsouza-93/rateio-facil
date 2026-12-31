const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { noteEditing: scenario } = require('../fixtures/e2e/data/expenses.data');
const { brl } = require('../helpers/currency');

test('editar nota sem perder foco, manter pagador escolhido, excluir e resetar', async ({ seededRateio: rateio }) => {
  await rateio.items.add(scenario.item);
  await rateio.notes.startEdit();
  const edit = rateio.notes.edit;
  await edit.name.fill('');
  await edit.name.pressSequentially(scenario.updated.name);
  await expect(edit.name).toBeFocused();
  await edit.payer.selectOption(scenario.updated.payer);
  await rateio.notes.saveEdit();

  await expect(rateio.notes.rows).toContainText(scenario.updated.name);
  await expect(rateio.notes.rows).toContainText(scenario.updated.payer);
  await rateio.notes.payer.selectOption(scenario.nextPayer);
  await rateio.notes.collapseDetails();
  await expect(rateio.notes.payer).toHaveValue(scenario.nextPayer);

  await rateio.notes.remove();
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.totalAfterDeletion));
  await expect(rateio.items.saveButton).toBeDisabled();
  await rateio.reset();
  await rateio.reload();
  await expect(rateio.notes.addButton).toBeDisabled();
});
