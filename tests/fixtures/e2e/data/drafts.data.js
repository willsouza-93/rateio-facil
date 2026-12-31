const warnings = {
  remoteChange: 'outra aba',
  draftPreserved: 'rascunhos foram preservados',
  conflict: 'Conflito',
  discard: 'Descartar todos os rascunhos'
};

const newItem = {
  existing: { name: 'Existente', value: '10' },
  secondNote: { name: 'Padaria', payer: 'Bia' },
  draft: { name: 'Rascunho novo', value: '7,25', destination: 'pessoal', owner: 'Caio', observation: 'Ainda digitando' },
  remoteItem: { name: 'Remoto', value: '4' },
  expected: { total: '21,25' }
};

const newNoteAndPerson = {
  draftNote: { name: 'Farmácia pendente', payer: 'Caio' },
  draftPerson: 'Dora pendente',
  remotePeople: ['Eva']
};

const existingItem = {
  item: { name: 'Compra', value: '10' },
  edit: { name: 'Compra revisada', value: '12,50', destination: 'pessoal', owner: 'Bia', observation: 'Observação pendente' },
  remoteItem: { name: 'Item remoto', value: '3' },
  expected: { total: '15,50' }
};

const existingNote = {
  edit: { name: 'Mercado atualizado', payer: 'Bia' },
  remoteItem: { name: 'Item remoto', value: '3' },
  expected: { total: '3,00' }
};

const existingPerson = {
  originalName: 'Ana',
  updatedName: 'Ana Maria',
  remoteItem: { name: 'Item remoto', value: '4', owner: 'Ana' }
};

const itemConflict = {
  item: { name: 'Compra', value: '10' },
  local: { name: 'Meu rascunho', value: '15' },
  remote: { value: '20' },
  expected: { total: '20,00' }
};

const removedNote = {
  secondNote: { name: 'Padaria', payer: 'Bia' },
  draft: { name: 'Não redirecionar', value: '8' },
  expected: { notes: [{ name: 'Padaria', items: 0 }] }
};

module.exports = { warnings, newItem, newNoteAndPerson, existingItem, existingNote, existingPerson, itemConflict, removedNote };
