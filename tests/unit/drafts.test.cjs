const { test } = require('node:test');
const assert = require('node:assert/strict');
const { canRebaseDrafts } = require('../../src/application/drafts.mjs');
const { independentChanges, changedNote, changedItem, removedReferences } = require('../fixtures/unit/drafts.cjs');

test('rebase: mudanças independentes preservam todos os rascunhos', () => {
  const { before, after, draft } = independentChanges();
  assert.equal(canRebaseDrafts(before, after, draft), true);
});

test('rebase: não retargeta item se a nota original é removida ou alterada', () => {
  const { before, removed, changed, draft } = changedNote();
  assert.equal(canRebaseDrafts(before, removed, draft), false);
  assert.equal(canRebaseDrafts(before, changed, draft), false);
});

test('rebase: não sobrescreve o mesmo item editado ou excluído remotamente', () => {
  const { before, changed, removed, draft } = changedItem();
  assert.equal(canRebaseDrafts(before, changed, draft), false);
  assert.equal(canRebaseDrafts(before, removed, draft), false);
});

test('rebase: recusa referências removidas de rascunhos de item, nota e participante', () => {
  const { before, after, drafts } = removedReferences();
  for (const draft of drafts) {
    assert.equal(canRebaseDrafts(before, after, draft), false);
  }
});
