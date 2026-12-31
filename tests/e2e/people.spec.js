const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { removal: scenario } = require('../fixtures/e2e/data/people.data');
const { brl } = require('../helpers/currency');

test('remover participante preserva item compartilhado e remove apenas os pessoais relacionados', async ({ rateio }) => {
  await rateio.open();
  await rateio.people.addMany(scenario.people);
  await rateio.notes.add(scenario.note);
  await rateio.items.add(scenario.shared);
  await rateio.items.add(scenario.personal);

  await rateio.people.open();
  await rateio.people.remove(scenario.removed);
  await rateio.people.close();

  await expect(rateio.items.list).toContainText(scenario.shared.name);
  await expect(rateio.items.rows).toHaveCount(1);
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
  await rateio.reload();
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
});
