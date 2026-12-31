const pwa = {
  offline: {
    item: { name: 'Offline', value: '7,50' },
    extraItem: { name: 'Mais um', value: '2,50' },
    expected: { initialTotal: '7,50', total: '10,00' }
  },
  activation: {
    people: ['Ana'],
    note: { name: 'Mercado', payer: 'Ana' },
    item: { name: 'Compra', value: '1,00' },
    expected: { navigationCount: 1 }
  }
};

module.exports = { pwa };
