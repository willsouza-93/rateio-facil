const { test } = require('node:test');
const assert = require('node:assert/strict');
const { splitCents, getSummary, getPaymentPlan, money } = require('../../rateio-core');
const { makeItem, makeNote } = require('../fixtures/unit/expenses.cjs');

const sum = values => values.reduce((a, b) => a + b, 0);

test('rateio de R$ 100/3: cada centavo e transferência conferem', () => {
  const s = getSummary([makeNote('n', 'Ana', [makeItem('i', '100,00')])], ['Ana', 'Bia', 'Caio']);
  assert.deepEqual(s.shares, [3334, 3333, 3333]);
  assert.equal(s.settlements[0].balance, -6666);
  assert.deepEqual(getPaymentPlan(s.settlements), [{ from: 'Bia', to: 'Ana', amount: 3333 }, { from: 'Caio', to: 'Ana', amount: 3333 }]);
  assert.equal(s.invoiceTotal, 10000);
  assert.equal(money(s.shares[0]).replace(/\s/g, ' '), 'R$ 33,34');
});

test('rateio R$ 0,02/3 não cria centavos', () => {
  assert.deepEqual(splitCents(2, 3), [1, 1, 0]);
  const s = getSummary([makeNote('n', 'Caio', [makeItem('i', '0,02')])], ['Ana', 'Bia', 'Caio']);
  assert.equal(sum(s.settlements.map(x => x.total)), 2);
  assert.equal(sum(getPaymentPlan(s.settlements).map(x => x.amount)), 2);
});

test('itens pessoais, múltiplas notas e pagadores', () => {
  const s = getSummary([makeNote('n', 'A', [makeItem('i', '30')]), makeNote('m', 'B', [makeItem('j', '6', 'pessoal', 'C')])], ['A', 'B', 'C']);
  assert.deepEqual(s.settlements.map(x => [x.total, x.alreadyPaid, x.balance]), [[1000, 3000, -2000], [1000, 600, 400], [1600, 0, 1600]]);
  assert.deepEqual(getPaymentPlan(s.settlements), [{ from: 'B', to: 'A', amount: 400 }, { from: 'C', to: 'A', amount: 1600 }]);
});

test('estado vazio e nomes reservados JavaScript', () => {
  assert.deepEqual(getSummary([], []).settlements, []);
  const s = getSummary([makeNote('n', '__proto__', [makeItem('i', '1', 'pessoal', 'constructor')])], ['__proto__', 'constructor']);
  assert.deepEqual(s.settlements.map(x => x.balance), [-100, 100]);
});

test('limite agregado evita perda de precisão', () => {
  assert.throws(() => getSummary([makeNote('n', 'A', [makeItem('x', '999.999.999,99'), makeItem('y', '0,01')])], ['A']), /limite/);
});

test('1000 cenários determinísticos: conservação de dinheiro, acerto integral, diferença de cotas <=1 centavo', () => {
  let seed = 1729;
  const rand = max => { seed = (Math.imul(seed, 1664525)+1013904223)>>>0; return seed%max };
  for (let scenario = 0; scenario<1000; scenario++) {
    const people = Array.from({ length: 1+rand(8) }, (_, i) => 'P'+i);
    const notes = Array.from({ length: 1+rand(5) }, (_, n) => makeNote('n'+n, people[rand(people.length)], Array.from({ length: 1+rand(8) }, (_, i) => {
      const cents = rand(100001);
      return makeItem(n+'-'+i, (cents/100).toFixed(2), rand(2)?'rateio': 'pessoal', people[rand(people.length)]);
    })));
    const s = getSummary(notes, people);
    assert.equal(sum(s.settlements.map(x => x.total)), s.invoiceTotal);
    assert.equal(sum(s.settlements.map(x => x.alreadyPaid)), s.invoiceTotal);
    assert.equal(sum(s.shares), s.sharedTotal);
    assert.ok(Math.max(...s.shares)-Math.min(...s.shares) <= 1);
    const balances = new Map(s.settlements.map(x => [x.person, x.balance]));
    for (const payment of getPaymentPlan(s.settlements)) {
      assert.ok(Number.isInteger(payment.amount) && payment.amount>0);
      assert.notEqual(payment.from, payment.to);
      balances.set(payment.from, balances.get(payment.from)-payment.amount);
      balances.set(payment.to, balances.get(payment.to)+payment.amount);
    }
    assert.ok([...balances.values()].every(v => v === 0), 'cenário '+scenario);
  }
});
