const { makeItem, makeNote } = require('./expenses.cjs');

const mixed = {
  people: ['Ana', 'Bia', 'Caio'],
  notes: [
    makeNote('n1', 'Ana', [makeItem('i1', '10,00'), makeItem('i2', '-0,02')]),
    makeNote('n2', 'Bia', [makeItem('i3', '2,50', 'pessoal', 'Caio')]),
    makeNote('n3', 'Caio', [makeItem('i4', '')])
  ],
  expected: {
    invoiceTotal: 1248,
    sharedTotal: 998,
    shares: [333, 333, 332],
    allocations: [
      { person: 'Ana', total: 333, personal: 0, sharedShare: 333, alreadyPaid: 998 },
      { person: 'Bia', total: 333, personal: 0, sharedShare: 333, alreadyPaid: 250 },
      { person: 'Caio', total: 582, personal: 250, sharedShare: 332, alreadyPaid: 0 }
    ],
    itemReferences: [
      ['i1', 'n1', 'n1', 'Ana'],
      ['i2', 'n1', 'n1', 'Ana'],
      ['i3', 'n2', 'n2', 'Bia'],
      ['i4', 'n3', 'n3', 'Caio']
    ]
  }
};

const invalidAllocations = [
  { name: 'pagador inexistente', notes: [makeNote('n', 'Bia', [makeItem('i', '1')])], error: /Pagador inválido/ },
  { name: 'dono inexistente', notes: [makeNote('n', 'Ana', [makeItem('i', '1', 'pessoal', 'Bia')])], error: /Destino ou dono inválido/ },
  { name: 'tipo desconhecido', notes: [makeNote('n', 'Ana', [makeItem('i', '1', 'desconhecido')])], error: /Destino ou dono inválido/ },
  {
    name: 'limite da soma absoluta mesmo com valores negativos',
    notes: [makeNote('n', 'Ana', [makeItem('i', '999.999.999,99'), makeItem('j', '-0,01')])],
    error: /Total acima do limite/
  }
];
const knownPeople = ['Ana'];

module.exports = { mixed, invalidAllocations, knownPeople };
