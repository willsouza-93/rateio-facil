const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateItem, removeParticipant } = require('../../rateio-core');
const { makeItem, makeNote } = require('../fixtures/unit/expenses.cjs');

test('validação de criação/edição: zero nomeado, dono, tipo e valor obrigatório', () => {
  assert.equal(validateItem(makeItem('Grátis', '0'), ['Ana']), null);
  assert.ok(validateItem(makeItem('', '0'), ['Ana']));
  assert.ok(validateItem(makeItem('A', ''), ['Ana']));
  assert.ok(validateItem(makeItem('A', '-1'), ['Ana']));
  assert.ok(validateItem(makeItem('A', '2', 'pessoal', 'Bia'), ['Ana']));
  assert.ok(validateItem(makeItem('A', '2', 'outro'), ['Ana']));
  assert.equal(validateItem(makeItem('A', '2', 'pessoal', 'Ana'), ['Ana']), null);
});

test('remover pessoa preserva itens compartilhados de outras notas', () => {
  const notes = [makeNote('n', 'Ana', [makeItem('a', '3', 'rateio', 'Bia'), makeItem('b', '2', 'pessoal', 'Bia'), makeItem('c', '1', 'pessoal', 'Ana')]), makeNote('m', 'Bia', [makeItem('d', '1')])];
  assert.deepEqual(removeParticipant(notes, 'Bia').map(n => [n.id, n.items.map(i => i.id)]), [['n', ['a', 'c']]]);
});
