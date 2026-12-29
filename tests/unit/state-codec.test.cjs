const { test } = require('node:test');
const assert = require('node:assert/strict');
const { itemCents, decodeState } = require('../../rateio-core');
const { makeItem, makeNote } = require('../fixtures/unit/expenses.cjs');

test('migração: remove dono fantasma sem perder itens e mantém valores históricos vazios/negativos', () => {
  const state = { people: ['Ana', 'Bia'], notes: [makeNote('n', 'Ana', [makeItem('i', '10', 'rateio', 'Bia'), makeItem('j', ''), makeItem('k', '-1,00')])], activeNoteId: 'missing', expandedNotes: ['missing', 'n'] };
  const migrated = decodeState(JSON.stringify(state));
  assert.equal(migrated.notes[0].items[0].owner, '');
  assert.equal(migrated.notes[0].items.length, 3);
  assert.equal(migrated.activeNoteId, 'n');
  assert.deepEqual(migrated.expandedNotes, ['n']);
  assert.equal(itemCents(''), 0);
  assert.equal(itemCents('-1,00'), -100);
});

for (const raw of ['{', 'null', '[]', '{"people":[],"notes":[null]}', '{"people":["A","a"],"notes":[]}']) {
  test('estado inválido rejeitado: '+raw, () => assert.throws(() => decodeState(raw)));
}

test('não aceita nota sem pagador, itens inválidos ou dono inexistente', () => {
  for (const n of [makeNote('n', 'B', [makeItem('x', '1')]), makeNote('n', 'A', [makeItem('x', 'abc')]), makeNote('n', 'A', [makeItem('x', '1', 'pessoal', 'B')])]) {
    assert.throws(() => decodeState(JSON.stringify({ people: ['A'], notes: [n] })));
  }
});
