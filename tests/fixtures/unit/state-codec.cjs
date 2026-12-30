const { makeItem, makeNote } = require('./expenses.cjs');

const historical = {
  state: {
    people: ['Ana', 'Bia'],
    notes: [makeNote('n', 'Ana', [makeItem('i', '10', 'rateio', 'Bia'), makeItem('j', ''), makeItem('k', '-1,00')])],
    activeNoteId: 'missing',
    expandedNotes: ['missing', 'n']
  },
  expected: { owner: '', itemsCount: 3, activeNoteId: 'n', expandedNotes: ['n'] },
  historicalValues: [['', 0], ['-1,00', -100]]
};

const invalidStates = ['{', 'null', '[]', '{"people":[],"notes":[null]}', '{"people":["A","a"],"notes":[]}'];

const invalidNotes = {
  people: ['A'],
  notes: [
    makeNote('n', 'B', [makeItem('x', '1')]),
    makeNote('n', 'A', [makeItem('x', 'abc')]),
    makeNote('n', 'A', [makeItem('x', '1', 'pessoal', 'B')])
  ]
};

module.exports = { historical, invalidStates, invalidNotes };
