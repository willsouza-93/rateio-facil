const { makeItem, makeNote } = require('./expenses.cjs');

const validation = {
  people: ['Ana'],
  validZero: makeItem('Grátis', '0'),
  invalidItems: [
    makeItem('', '0'),
    makeItem('A', ''),
    makeItem('A', '-1'),
    makeItem('A', '2', 'pessoal', 'Bia'),
    makeItem('A', '2', 'outro')
  ],
  validPersonal: makeItem('A', '2', 'pessoal', 'Ana')
};

const removal = {
  notes: [
    makeNote('n', 'Ana', [makeItem('a', '3', 'rateio', 'Bia'), makeItem('b', '2', 'pessoal', 'Bia'), makeItem('c', '1', 'pessoal', 'Ana')]),
    makeNote('m', 'Bia', [makeItem('d', '1')])
  ],
  person: 'Bia',
  expected: [['n', ['a', 'c']]]
};

module.exports = { validation, removal };
