const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { concurrency } = require('../fixtures/e2e/data/concurrency.data');
const { suppressStorageEvents, injectConcurrentParticipant } = require('../support/fault-injection');
const { readState } = require('../support/storage');
const { brl } = require('../helpers/currency');

test('persistência entre abas: sincroniza participantes e recarregamento', async ({ rateio }) => {
  const scenario = concurrency.sync;
  await rateio.open();
  await rateio.people.addMany(scenario.initial);
  const second = await rateio.newTab();
  await second.people.addMany(scenario.remote);

  await expect(rateio.notes.payer).toHaveValue(scenario.initialPayer);
  await expect(rateio.storageWarning).toContainText(scenario.expected.warning);
  await rateio.notes.add(scenario.note);
  await expect(second.notes.rows).toContainText(scenario.note.name);
  await second.reload();
  await expect(second.notes.rows).toContainText(scenario.note.payer);
});

test('aba desatualizada: cadastro é reaplicado sem sobrescrever dados remotos', async ({ rateio, page }) => {
  const scenario = concurrency.stale;
  await suppressStorageEvents(page);
  await rateio.open();
  await rateio.people.addMany(scenario.initial);
  const second = await rateio.newTab();
  await second.people.addMany(scenario.remote);
  await rateio.people.addMany(scenario.local);

  expect((await readState(page)).people).toEqual(scenario.expected.people);
  await expect(second.summary.person(scenario.expected.newParticipant)).toBeVisible();
});

test('corrida entre pré-validação e gravação: reverte tentativa e mantém rascunho para retry', async ({ seededRateio: rateio, page }) => {
  const scenario = concurrency.race;
  await rateio.items.name.fill(scenario.draft.name);
  await rateio.items.value.fill(scenario.draft.value);
  await injectConcurrentParticipant(page, scenario.remoteParticipant);

  await rateio.items.submit();
  await expect(rateio.storageWarning).toContainText(scenario.expected.warning);
  await expect(rateio.items.name).toHaveValue(scenario.draft.name);
  await expect(rateio.items.value).toHaveValue(scenario.draft.value);
  await expect(rateio.items.rows).toHaveCount(0);
  expect((await readState(page)).people).toContain(scenario.remoteParticipant);

  await rateio.items.submit();
  await expect(rateio.items.rows).toHaveCount(1);
  await expect(rateio.summary.person(scenario.remoteParticipant)).toBeVisible();
  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
});

test('após salvar nota com outro pagador, aba limpa continua sincronizando automaticamente', async ({ seededRateio: rateio }) => {
  const scenario = concurrency.cleanTab;
  await rateio.notes.add(scenario.note);
  const second = await rateio.newTab();
  await second.items.add(scenario.remoteItem);

  await expect(rateio.summary.total).toHaveText(brl(scenario.expected.total));
  await expect(rateio.notes.payer).toHaveValue(scenario.note.payer);
});
