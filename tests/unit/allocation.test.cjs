const { test } = require('node:test');
const assert = require('node:assert/strict');
const { allocateExpenses } = require('../../src/domain/allocation.mjs');
const { mixed, invalidAllocations, knownPeople } = require('../fixtures/unit/allocation.cjs');

test('alocação combina cotas, despesas pessoais e adiantamentos sem calcular saldos', () => {
  const { notes, people, expected } = mixed;
  const original = structuredClone({ notes, people });
  const allocation = allocateExpenses(notes, people);

  assert.equal(allocation.invoiceTotal, expected.invoiceTotal);
  assert.equal(allocation.sharedTotal, expected.sharedTotal);
  assert.deepEqual(allocation.shares, expected.shares);
  assert.deepEqual(allocation.allocations, expected.allocations);
  assert.deepEqual(
    allocation.allItems.map(item => [item.id, item.noteId, item.noteName, item.payer]),
    expected.itemReferences
  );
  assert.deepEqual({ notes, people }, original);
});

for (const { name, notes, error } of invalidAllocations) {
  test(`alocação rejeita inconsistência: ${name}`, () => {
    assert.throws(() => allocateExpenses(notes, knownPeople), error);
  });
}
