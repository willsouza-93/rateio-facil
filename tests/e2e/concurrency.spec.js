const { test, expect, openApp } = require('../fixtures/rateio.fixture');
const { STORAGE_KEY } = require('../fixtures/storage-keys');
const { addPeople, addNote, addItem, itemNameField, itemValueField } = require('../helpers/rateio-ui');
const { waitForSettled } = require('../helpers/interactions');
const { brl } = require('../helpers/currency');

test('persistência entre abas: sincroniza participantes e recarregamento', async ({ page, context }) => {
  await openApp(page);
  await addPeople(page, ['Ana']);
  const second = await context.newPage();
  await second.goto('/');
  await addPeople(second, ['Bia']);
  await expect(page.getByRole('combobox', { name: 'Quem pagou essa nota?' })).toHaveValue('Ana');
  await expect(page.getByTestId('storageWarning')).toContainText('outra aba');
  await addNote(page, 'Mercado', 'Bia');
  await expect(second.getByTestId('note-row')).toContainText('Mercado');
  await second.reload();
  await expect(second.getByTestId('note-row')).toContainText('Bia');
});

test('aba desatualizada: cadastro é reaplicado sem sobrescrever dados remotos', async ({ page, context }) => {
  // Simulates a suspended tab which has not yet processed storage events.
  await page.addInitScript(() => window.addEventListener('storage', e => e.stopImmediatePropagation(), true));
  await openApp(page);
  await addPeople(page, ['Ana']);
  const second = await context.newPage();
  await second.goto('/');
  await addPeople(second, ['Bia']);
  await addPeople(page, ['Caio']);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).people, STORAGE_KEY)).toEqual(['Ana', 'Bia', 'Caio']);
  await expect(second.getByTestId('person-summary').filter({ hasText: 'Caio' })).toBeVisible();
});

test('corrida entre pré-validação e gravação: reverte tentativa e mantém rascunho para retry', async ({ seededPage: page }) => {
  await itemNameField(page).fill('Rascunho concorrente');
  await itemValueField(page).fill('5');
  await page.evaluate(key => {
    // Fault-injection: imitates a legacy tab writing between preflight and
    // the final optimistic check, regardless of Web Locks availability.
    const actual = window.localStorage; let reads = 0;
    const adapter = {
      getItem: k => {
        if (k === key && ++reads === 2) {
          const remote = JSON.parse(actual.getItem(k));
          remote.people.push('Dora');
          actual.setItem(k, JSON.stringify(remote));
        }
        return actual.getItem(k);
      },
      setItem: (k, v) => actual.setItem(k, v)
    };
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => adapter });
  }, STORAGE_KEY);
  await page.getByRole('button', { name: 'Salvar item' }).click();
  await waitForSettled(page);
  await expect(page.getByTestId('storageWarning')).toContainText('alteração atual não foi salva');
  await expect(itemNameField(page)).toHaveValue('Rascunho concorrente');
  await expect(itemValueField(page)).toHaveValue('5');
  await expect(page.getByTestId('item-row')).toHaveCount(0);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).people, STORAGE_KEY)).toContain('Dora');
  await page.getByRole('button', { name: 'Salvar item' }).click();
  await waitForSettled(page);
  await expect(page.getByTestId('item-row')).toHaveCount(1);
  await expect(page.getByTestId('person-summary').filter({ hasText: 'Dora' })).toBeVisible();
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('5,00'));
});

test('após salvar nota com outro pagador, aba limpa continua sincronizando automaticamente', async ({ seededPage: page, context }) => {
  await addNote(page, 'Padaria', 'Bia');
  const second = await context.newPage();
  await second.goto('/');
  await addItem(second, 'Remoto', '2');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('2,00'));
  await expect(page.getByRole('combobox', { name: 'Quem pagou essa nota?' })).toHaveValue('Bia');
});
