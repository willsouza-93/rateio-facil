const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseMoneyCents, itemCents, money, splitCents } = require('../../src/domain/money.mjs');
const { validAmounts, invalidAmounts, splits, formattedAmount, historicalAmounts } = require('../fixtures/unit/money.cjs');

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

for (const { total, count, expected } of splits) {
  test(`divisão estável de ${total} centavos entre ${count} pessoas`, () => {
    assert.deepEqual(splitCents(total, count), expected);
  });
}

test('formata centavos em reais', () => {
  assert.equal(money(formattedAmount.cents).replace(/\s/g, ' '), formattedAmount.expected);
});

for (const [value, cents] of historicalAmounts) {
  test(`interpreta valor histórico: ${JSON.stringify(value)}`, () => {
    assert.equal(itemCents(value), cents);
  });
}
