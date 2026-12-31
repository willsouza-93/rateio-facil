const { test } = require('node:test');
const assert = require('node:assert/strict');
const { decodeState } = require('../../src/infrastructure/state-codec.mjs');
const { historical, invalidStates, invalidNotes } = require('../fixtures/unit/state-codec.cjs');

test('migração: remove dono fantasma sem perder itens e mantém valores históricos vazios/negativos', () => {
  const migrated = decodeState(JSON.stringify(historical.state));

  assert.equal(migrated.notes[0].items[0].owner, historical.expected.owner);
  assert.equal(migrated.notes[0].items.length, historical.expected.itemsCount);
  assert.equal(migrated.activeNoteId, historical.expected.activeNoteId);
  assert.deepEqual(migrated.expandedNotes, historical.expected.expandedNotes);
  assert.deepEqual(migrated.notes[0].items.map(item => item.value), historical.expected.values);
});

for (const raw of invalidStates) {
  test('estado inválido rejeitado: ' + raw, () => assert.throws(() => decodeState(raw)));
}

test('não aceita nota sem pagador, itens inválidos ou dono inexistente', () => {
  for (const note of invalidNotes.notes) {
    assert.throws(() => decodeState(JSON.stringify({ people: invalidNotes.people, notes: [note] })));
  }
});
