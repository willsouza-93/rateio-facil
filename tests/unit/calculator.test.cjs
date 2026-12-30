const { test } = require('node:test');
const assert = require('node:assert/strict');
const { splitCents, getSummary, getPaymentPlan, money } = require('../../rateio-core');
const { equalShares, tinyShare, multipleNotes, reservedNames, aggregateLimit, generatedCases } = require('../fixtures/unit/calculator.cjs');
const { sum } = require('../helpers/amounts.cjs');

test('rateio de R$ 100/3: cada centavo e transferência conferem', () => {
  const summary = getSummary(equalShares.notes, equalShares.people);

  assert.deepEqual(summary.shares, equalShares.expected.shares);
  assert.equal(summary.settlements[0].balance, equalShares.expected.firstBalance);
  assert.deepEqual(getPaymentPlan(summary.settlements), equalShares.expected.payments);
  assert.equal(summary.invoiceTotal, equalShares.expected.invoiceTotal);
  assert.equal(money(summary.shares[0]).replace(/\s/g, ' '), equalShares.expected.formattedShare);
});

test('rateio R$ 0,02/3 não cria centavos', () => {
  assert.deepEqual(splitCents(tinyShare.cents, tinyShare.count), tinyShare.expected.shares);
  const summary = getSummary(tinyShare.notes, tinyShare.people);
  assert.equal(sum(summary.settlements.map(x => x.total)), tinyShare.expected.total);
  assert.equal(sum(getPaymentPlan(summary.settlements).map(x => x.amount)), tinyShare.expected.paymentsTotal);
});

test('itens pessoais, múltiplas notas e pagadores', () => {
  const summary = getSummary(multipleNotes.notes, multipleNotes.people);
  assert.deepEqual(summary.settlements.map(x => [x.total, x.alreadyPaid, x.balance]), multipleNotes.expected.settlements);
  assert.deepEqual(getPaymentPlan(summary.settlements), multipleNotes.expected.payments);
});

test('estado vazio e nomes reservados JavaScript', () => {
  assert.deepEqual(getSummary([], []).settlements, []);
  const summary = getSummary(reservedNames.notes, reservedNames.people);
  assert.deepEqual(summary.settlements.map(x => x.balance), reservedNames.expected.balances);
});

test('limite agregado evita perda de precisão', () => {
  assert.throws(() => getSummary(aggregateLimit.notes, aggregateLimit.people), aggregateLimit.expected);
});

test('1000 cenários determinísticos: conservação de dinheiro, acerto integral, diferença de cotas <=1 centavo', () => {
  for (const { index, people, notes } of generatedCases()) {
    const summary = getSummary(notes, people);
    assert.equal(sum(summary.settlements.map(x => x.total)), summary.invoiceTotal);
    assert.equal(sum(summary.settlements.map(x => x.alreadyPaid)), summary.invoiceTotal);
    assert.equal(sum(summary.shares), summary.sharedTotal);
    assert.ok(Math.max(...summary.shares) - Math.min(...summary.shares) <= 1);

    const balances = new Map(summary.settlements.map(x => [x.person, x.balance]));
    for (const payment of getPaymentPlan(summary.settlements)) {
      assert.ok(Number.isInteger(payment.amount) && payment.amount > 0);
      assert.notEqual(payment.from, payment.to);
      balances.set(payment.from, balances.get(payment.from) - payment.amount);
      balances.set(payment.to, balances.get(payment.to) + payment.amount);
    }
    assert.ok([...balances.values()].every(v => v === 0), 'cenário ' + index);
  }
});
