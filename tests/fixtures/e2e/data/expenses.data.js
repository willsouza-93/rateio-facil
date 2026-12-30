const basicRateio = {
  people: ['Ana', 'Bia', 'Caio'],
  note: { name: 'Mercado', payer: 'Ana' }
};

const settlement = {
  ...basicRateio,
  shared: { name: 'Compra', value: '100,00' },
  secondNote: { name: 'Padaria', payer: 'Bia' },
  personal: { name: 'Doce', value: '12.90', owner: 'Caio' },
  expected: {
    sharedTotal: '100,00',
    shareRange: /33,33.*33,34/,
    anaCredit: '66,66',
    biaPayment: /Bia paga.*33,33.*Ana/,
    caioPayment: /Caio paga.*33,33.*Ana/,
    total: '112,90',
    caioShare: '46,23'
  }
};

const itemValidation = {
  item: { name: 'Compra', value: '12.90' },
  invalidValues: ['abc', '1e3', '-10', ''],
  invalidEdit: 'abc',
  updated: { name: 'Carvão', value: '15,50', destination: 'pessoal', owner: 'Bia' },
  expected: { invalidMessage: 'valor válido', beforeEdit: '12,90', total: '15,50', sharedTotal: '0,00' }
};

const noteEditing = {
  item: { name: 'Compra', value: '12,50' },
  updated: { name: 'Novo mercado', payer: 'Bia' },
  nextPayer: 'Caio',
  expected: { totalAfterDeletion: '0,00' }
};

module.exports = { basicRateio, settlement, itemValidation, noteEditing };
