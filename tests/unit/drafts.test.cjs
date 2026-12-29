const { test } = require('node:test');
const assert = require('node:assert/strict');
const { canRebaseDrafts } = require('../../rateio-core');
const { baseState, makeDrafts } = require('../fixtures/unit/drafts.cjs');

test('rebase: mudanças independentes preservam todos os rascunhos', () => {
  const before = baseState(), after = baseState();
  after.people.push('Caio'); after.notes[0].items.push({ id: 'remote' });
  assert.equal(canRebaseDrafts(before, after, makeDrafts({
    item: { dirty: true, noteId: 'n', type: 'pessoal', owner: 'Bia' },
    note: { dirty: true, payer: 'Ana' }, editingItem: { noteId: 'n', itemId: 'i', type: 'pessoal', owner: 'Bia' },
    editingNote: { noteId: 'n', payer: 'Bia' }, editingPerson: { original: 'Ana' }
  })), true);
});

test('rebase: não retargeta item se a nota original é removida ou alterada', () => {
  const before = baseState(), removed = baseState(), changed = baseState();
  removed.notes = []; changed.notes[0].payer = 'Bia';
  const draft = makeDrafts({ item: { dirty: true, noteId: 'n', type: 'rateio' } });
  assert.equal(canRebaseDrafts(before, removed, draft), false);
  assert.equal(canRebaseDrafts(before, changed, draft), false);
});

test('rebase: não sobrescreve o mesmo item editado ou excluído remotamente', () => {
  const before = baseState(), changed = baseState(), removed = baseState();
  changed.notes[0].items[0].value = '20'; removed.notes[0].items = [];
  const draft = makeDrafts({ editingItem: { noteId: 'n', itemId: 'i', type: 'pessoal', owner: 'Bia' } });
  assert.equal(canRebaseDrafts(before, changed, draft), false);
  assert.equal(canRebaseDrafts(before, removed, draft), false);
});

test('rebase: recusa referências removidas de rascunhos de item, nota e participante', () => {
  const before = baseState(), after = baseState(); after.people = ['Ana'];
  assert.equal(canRebaseDrafts(before, after, makeDrafts({ item: { dirty: true, noteId: 'n', type: 'pessoal', owner: 'Bia' } })), false);
  assert.equal(canRebaseDrafts(before, after, makeDrafts({ note: { dirty: true, payer: 'Bia' } })), false);
  assert.equal(canRebaseDrafts(before, after, makeDrafts({ editingNote: { noteId: 'n', payer: 'Bia' } })), false);
  assert.equal(canRebaseDrafts(before, after, makeDrafts({ editingPerson: { original: 'Bia' } })), false);
});
