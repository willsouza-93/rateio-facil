const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseMoneyCents } = require('../../rateio-core');
const { validAmounts, invalidAmounts } = require('../fixtures/unit/money.cjs');

for (const [input, expected] of validAmounts) {
  test('parse válido: ' + input, () => {
    assert.equal(parseMoneyCents(input), expected);
  });
}

for (const input of invalidAmounts) {
  test('rejeita valor inválido: ' + input, () => {
    assert.equal(parseMoneyCents(input), null);
  });
}
