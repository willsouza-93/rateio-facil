const concurrency = {
  sync: {
    initial: ['Ana'],
    remote: ['Bia'],
    initialPayer: 'Ana',
    note: { name: 'Mercado', payer: 'Bia' },
    expected: { warning: 'outra aba' }
  },
  stale: {
    initial: ['Ana'],
    remote: ['Bia'],
    local: ['Caio'],
    expected: { people: ['Ana', 'Bia', 'Caio'], newParticipant: 'Caio' }
  },
  race: {
    draft: { name: 'Rascunho concorrente', value: '5' },
    remoteParticipant: 'Dora',
    expected: { warning: 'alteração atual não foi salva', total: '5,00' }
  },
  cleanTab: {
    note: { name: 'Padaria', payer: 'Bia' },
    remoteItem: { name: 'Remoto', value: '2' },
    expected: { total: '2,00' }
  }
};

module.exports = { concurrency };
