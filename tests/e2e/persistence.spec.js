const { test, expect, openApp } = require('../fixtures/rateio.fixture');
const { STORAGE_KEY, TUTORIAL_KEY } = require('../fixtures/storage-keys');
const { addPeople, addNote, addItem } = require('../helpers/rateio-ui');
const { brl } = require('../helpers/currency');

test('localStorage inválido não derruba app nem sobrescreve dados originais', async ({ page }) => {
  await page.addInitScript(({ key, tutorial }) => {
    localStorage.setItem(tutorial, '1');
    localStorage.setItem(key, '{"people":[],"notes":[null]}');
  }, { key: STORAGE_KEY, tutorial: TUTORIAL_KEY });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByTestId('storageWarning')).toContainText('Dados salvos inválidos');
  await addPeople(page, ['Ana']);
  expect(await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY)).toBe('{"people":[],"notes":[null]}');
  expect(errors).toEqual([]);
});

test('localStorage indisponível mantém sessão funcional e alerta', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError') } });
  });
  await page.goto('/');
  await page.getByRole('dialog', { name: 'Gerenciar pessoas' }).getByRole('button', { name: 'Finalizar' }).click();
  await expect(page.getByTestId('storageWarning')).toContainText('Armazenamento indisponível');
  await addPeople(page, ['Ana']);
  await addNote(page, 'Mercado', 'Ana');
  await addItem(page, 'Compra', '10,00');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('10,00'));
});

test('falha ao gravar: avisa que a sessão não foi persistida e mantém dados em memória', async ({ page }) => {
  // WebKit's native Storage proxy may bypass prototype overrides.
  // Replace only this page's storage accessor with a fault-injection adapter.
  await page.addInitScript(key => {
    const actual = window.localStorage;
    const adapter = {
      getItem: k => actual.getItem(k),
      setItem: (k, v) => {
        if (k === key) throw new DOMException('quota', 'QuotaExceededError');
        return actual.setItem(k, v);
      }
    };
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => adapter });
  }, STORAGE_KEY);
  await openApp(page);
  expect(await page.evaluate(key => {
    try { localStorage.setItem(key, 'probe'); return 'unexpected success' }
    catch (error) { return error.name }
  }, STORAGE_KEY)).toBe('QuotaExceededError');
  await addPeople(page, ['Ana']);
  await expect(page.getByTestId('storageWarning')).toContainText('Não foi possível salvar');
  await addNote(page, 'Mercado', 'Ana');
  await addItem(page, 'Compra', '3,50');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('3,50'));
  expect(await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY)).toBeNull();
});
