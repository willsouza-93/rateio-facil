const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseMoneyCents } = require('../../rateio-core');

for (const [input, expected] of [
  ['12,90', 1290], ['12.90', 1290], ['R$ 1.234,56', 123456], ['1.234', 123400],
  ['0', 0], ['0,01', 1], ['12,9', 1290], ['  20  ', 2000], ['0.02', 2], ['999.999.999,99', 99999999999]
]) test('parse válido: '+input, () => assert.equal(parseMoneyCents(input), expected));

for (const input of ['', 'abc', '1e3', 'Infinity', '-10', '1,234', '1.2.3', '12,90x', '1 2', '1.000.000.000,00', null]) {
  test('rejeita valor inválido: '+input, () => assert.equal(parseMoneyCents(input), null));
}
