const { test: base, expect } = require('@playwright/test');
const { TUTORIAL_KEY } = require('./storage-keys');
const { addPeople, addNote } = require('../helpers/rateio-ui');

async function openApp(page) {
  await page.addInitScript(key => localStorage.setItem(key, '1'), TUTORIAL_KEY);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Rateio: divisão + itens pessoais' })).toBeVisible();
}

async function seedBasicRateio(page) {
  await openApp(page);
  await addPeople(page, ['Ana', 'Bia', 'Caio']);
  await addNote(page, 'Mercado', 'Ana');
}

const test = base.extend({
  // Opt-in, test-scoped setup; uses the same page/context as the scenario.
  seededPage: async ({ page }, use) => {
    await seedBasicRateio(page);
    await use(page);
  }
});

module.exports = { test, expect, openApp, seedBasicRateio };
