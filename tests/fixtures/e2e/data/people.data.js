const removal = {
  // Bia is first, the old default owner for every shared item.
  people: ['Bia', 'Ana', 'Caio'],
  note: { name: 'Mercado', payer: 'Ana' },
  shared: { name: 'Compartilhado', value: '20' },
  personal: { name: 'Pessoal', value: '5', owner: 'Bia' },
  removed: 'Bia',
  expected: { total: '20,00' }
};

const payload = "D'Ávila <img src=x onerror=alert(1)>";
const security = {
  payload,
  people: [payload, 'Bia'],
  note: { name: 'Mercado', payer: payload },
  item: { name: 'Compra', value: '10' },
  updatedName: "D'Ávila",
  expected: { total: '10,00' }
};

module.exports = { removal, security };
