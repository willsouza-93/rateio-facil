const { makeItem, makeNote } = require('./expenses.cjs');

const equalShares = {
  people: ['Ana', 'Bia', 'Caio'],
  notes: [makeNote('n', 'Ana', [makeItem('i', '100,00')])],
  expected: {
    shares: [3334, 3333, 3333],
    firstBalance: -6666,
    payments: [{ from: 'Bia', to: 'Ana', amount: 3333 }, { from: 'Caio', to: 'Ana', amount: 3333 }],
    invoiceTotal: 10000
  }
};

const tinyShare = {
  people: ['Ana', 'Bia', 'Caio'],
  notes: [makeNote('n', 'Caio', [makeItem('i', '0,02')])],
  expected: { shares: [1, 1, 0], total: 2, paymentsTotal: 2 }
};

const multipleNotes = {
  people: ['A', 'B', 'C'],
  notes: [makeNote('n', 'A', [makeItem('i', '30')]), makeNote('m', 'B', [makeItem('j', '6', 'pessoal', 'C')])],
  expected: {
    settlements: [[1000, 3000, -2000], [1000, 600, 400], [1600, 0, 1600]],
    payments: [{ from: 'B', to: 'A', amount: 400 }, { from: 'C', to: 'A', amount: 1600 }]
  }
};

const reservedNames = {
  people: ['__proto__', 'constructor'],
  notes: [makeNote('n', '__proto__', [makeItem('i', '1', 'pessoal', 'constructor')])],
  expected: { balances: [-100, 100] }
};

const aggregateLimit = {
  people: ['A'],
  notes: [makeNote('n', 'A', [makeItem('x', '999.999.999,99'), makeItem('y', '0,01')])],
  expected: /limite/
};

function* generatedCases() {
  let seed = 1729;
  const rand = max => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % max;
  };

  for (let index = 0; index < 1000; index++) {
    const people = Array.from({ length: 1 + rand(8) }, (_, i) => 'P' + i);
    const notes = Array.from({ length: 1 + rand(5) }, (_, n) => makeNote(
      'n' + n,
      people[rand(people.length)],
      Array.from({ length: 1 + rand(8) }, (_, i) => {
        const cents = rand(100001);
        return makeItem(n + '-' + i, (cents / 100).toFixed(2), rand(2) ? 'rateio' : 'pessoal', people[rand(people.length)]);
      })
    ));
    yield { index, people, notes };
  }
}

const paymentPlan = {
  settlements: [
    { person: 'A', balance: 250 },
    { person: 'B', balance: -100 },
    { person: 'C', balance: 0 },
    { person: 'D', balance: -300 },
    { person: 'E', balance: 150 }
  ],
  expected: [
    { from: 'A', to: 'B', amount: 100 },
    { from: 'A', to: 'D', amount: 150 },
    { from: 'E', to: 'D', amount: 150 }
  ]
};

const unbalanced = [
  { person: 'A', balance: 100 },
  { person: 'B', balance: -99 }
];

module.exports = { equalShares, tinyShare, multipleNotes, reservedNames, aggregateLimit, generatedCases, paymentPlan, unbalanced };
