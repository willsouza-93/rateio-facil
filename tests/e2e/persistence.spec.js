const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { persistence } = require('../fixtures/e2e/data/persistence.data');
const { seedRawState, readRawState, probeWriteError } = require('../support/storage');
const { blockStorage, rejectStorageWrites } = require('../support/fault-injection');
const { collectPageErrors } = require('../support/browser');
const { brl } = require('../helpers/currency');

test('localStorage inválido não derruba app nem sobrescreve dados originais', async ({ rateio, page }) => {
  const scenario = persistence.invalid;
  await seedRawState(page, scenario.raw);
  const errors = collectPageErrors(page);
  await rateio.navigate();

  await expect(rateio.storageWarning).toContainText(scenario.expected.warning);
  await rateio.people.addMany(scenario.people);
  expect(await readRawState(page)).toBe(scenario.raw);
  expect(errors).toEqual([]);
});

test('localStorage indisponível mantém sessão funcional e alerta', async ({ rateio, page }) => {
  const scenario = persistence.blocked;
  await blockStorage(page);
  await rateio.navigate();
  await rateio.people.finishTutorial();
  await expect(rateio.storageWarning).toContainText(scenario.expected.warning);

  await rateio.people.addMany(scenario.people);
  await rateio.notes.add(scenario.note);
  await rateio.items.add(scenario.item);
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
});

test('falha ao gravar: avisa que a sessão não foi persistida e mantém dados em memória', async ({ rateio, page }) => {
  const scenario = persistence.writeFailure;
  await rejectStorageWrites(page);
  await rateio.open();
  expect(await probeWriteError(page)).toBe(scenario.expected.error);

  await rateio.people.addMany(scenario.people);
  await expect(rateio.storageWarning).toContainText(scenario.expected.warning);
  await rateio.notes.add(scenario.note);
  await rateio.items.add(scenario.item);
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
  expect(await readRawState(page)).toBeNull();
});
