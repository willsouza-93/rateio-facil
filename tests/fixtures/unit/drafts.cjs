const baseState = () => ({
  people: ['Ana', 'Bia'],
  notes: [{
    id: 'n',
    name: 'Mercado',
    payer: 'Ana',
    items: [{ id: 'i', name: 'Compra', value: '10', type: 'pessoal', owner: 'Bia', notes: '' }]
  }]
});

const makeDrafts = (fields = {}) => ({
  item: { dirty: false },
  note: { dirty: false },
  editingNote: null,
  editingItem: null,
  editingPerson: null,
  ...fields
});

module.exports = { baseState, makeDrafts };
