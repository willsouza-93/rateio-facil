const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { itemValidation: scenario } = require('../fixtures/e2e/data/expenses.data');
const { brl } = require('../helpers/currency');

test('validação idêntica na inclusão e edição, mudança de destino e edição sem perder foco', async ({ seededRateio: rateio }) => {
  await rateio.items.name.fill(scenario.item.name);
  for (const invalid of scenario.invalidValues) {
    await rateio.items.value.fill(invalid);
    expect(await rateio.items.acceptValidationDialog()).toContain(scenario.expected.invalidMessage);
    await expect(rateio.items.rows).toHaveCount(0);
  }

  await rateio.items.add(scenario.item);
  await rateio.items.startEdit();
  const edit = rateio.items.edit;
  await edit.name.fill('');
  await edit.name.pressSequentially(scenario.updated.name);
  await expect(edit.name).toBeFocused();
  await expect(edit.name).toHaveValue(scenario.updated.name);

  await edit.value.fill(scenario.invalidEdit);
  expect(await rateio.items.acceptValidationDialog({ editing: true })).toContain(scenario.expected.invalidMessage);
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.beforeEdit));

  await edit.value.fill(scenario.updated.value);
  await edit.destination.selectOption(scenario.updated.destination);
  await expect(edit.owner).toBeEnabled();
  await edit.owner.selectOption(scenario.updated.owner);
  await rateio.items.saveEdit();

  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
  await expect(rateio.summary.sharedTotal).toHaveText(brl(scenario.expected.sharedTotal));
  await expect(rateio.items.rows).toContainText(scenario.updated.name);
  await expect(rateio.items.rows).toContainText(scenario.updated.owner);
});
