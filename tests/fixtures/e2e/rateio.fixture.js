const { test: base, expect } = require('@playwright/test');
const { RateioPage } = require('../../pages/rateio.page');
const { basicRateio } = require('./data/expenses.data');

async function seedRateio(rateio, data = basicRateio) {
  await rateio.open();
  await rateio.people.addMany(data.people);
  await rateio.notes.add(data.note);
}

const test = base.extend({
  rateio: async ({ page }, use) => {
    await use(new RateioPage(page));
  },
  // Opt-in setup preserves the same test-scoped page and context.
  seededRateio: async ({ rateio }, use) => {
    await seedRateio(rateio);
    await use(rateio);
  }
});

module.exports = { test, expect, seedRateio };
