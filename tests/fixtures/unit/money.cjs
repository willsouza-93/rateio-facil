const validAmounts = [
  ['12,90', 1290],
  ['12.90', 1290],
  ['R$ 1.234,56', 123456],
  ['1.234', 123400],
  ['0', 0],
  ['0,01', 1],
  ['12,9', 1290],
  ['  20  ', 2000],
  ['0.02', 2],
  ['999.999.999,99', 99999999999]
];

const invalidAmounts = ['', 'abc', '1e3', 'Infinity', '-10', '1,234', '1.2.3', '12,90x', '1 2', '1.000.000.000,00', null];

const splits = [
  { total: 2, count: 3, expected: [1, 1, 0] },
  { total: -2, count: 3, expected: [0, -1, -1] },
  { total: 0, count: 0, expected: [] }
];

const formattedAmount = { cents: 3334, expected: 'R$ 33,34' };

const historicalAmounts = [['', 0], ['-1,00', -100]];

module.exports = { validAmounts, invalidAmounts, splits, formattedAmount, historicalAmounts };
