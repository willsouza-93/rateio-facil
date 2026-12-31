const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateItem, removeParticipant } = require('../../src/domain/ledger.mjs');
const { validation, removal } = require('../fixtures/unit/ledger.cjs');

test('validação de criação/edição: zero nomeado, dono, tipo e valor obrigatório', () => {
  assert.equal(validateItem(validation.validZero, validation.people), null);
  for (const item of validation.invalidItems) {
    assert.ok(validateItem(item, validation.people));
  }
  assert.equal(validateItem(validation.validPersonal, validation.people), null);
});

test('remover pessoa preserva itens compartilhados de outras notas', () => {
  const notes = removeParticipant(removal.notes, removal.person);
  assert.deepEqual(notes.map(note => [note.id, note.items.map(item => item.id)]), removal.expected);
});
