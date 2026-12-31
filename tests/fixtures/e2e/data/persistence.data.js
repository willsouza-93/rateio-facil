const persistence = {
  invalid: {
    raw: '{"people":[],"notes":[null]}',
    people: ['Ana'],
    expected: { warning: 'Dados salvos inválidos' }
  },
  blocked: {
    people: ['Ana'],
    note: { name: 'Mercado', payer: 'Ana' },
    item: { name: 'Compra', value: '10,00' },
    expected: { warning: 'Armazenamento indisponível', total: '10,00' }
  },
  writeFailure: {
    people: ['Ana'],
    note: { name: 'Mercado', payer: 'Ana' },
    item: { name: 'Compra', value: '3,50' },
    expected: { error: 'QuotaExceededError', warning: 'Não foi possível salvar', total: '3,50' }
  }
};

module.exports = { persistence };
