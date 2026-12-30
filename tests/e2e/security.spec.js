const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { security: scenario } = require('../fixtures/e2e/data/people.data');
const { rejectUnexpectedDialogs } = require('../support/browser');
const { brl } = require('../helpers/currency');

test('nomes com apóstrofos e HTML são texto; editar pessoa preserva foco e vínculos', async ({ rateio, page }) => {
  await rateio.open();
  rejectUnexpectedDialogs(page);
  await rateio.people.addMany(scenario.people);
  await rateio.notes.add(scenario.note);
  await rateio.items.add(scenario.item);

  await rateio.people.open();
  await expect(rateio.people.row(scenario.payload)).toBeVisible();
  await rateio.people.startEdit(scenario.payload);
  const field = rateio.people.edit.name;
  await field.fill('');
  await field.pressSequentially(scenario.updatedName);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(scenario.updatedName);
  await rateio.people.saveEdit();
  await rateio.people.close();

  await expect(rateio.notes.list).toContainText(scenario.updatedName);
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
  await expect(rateio.items.images).toHaveCount(0);
});
