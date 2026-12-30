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

function independentChanges() {
  const before = baseState();
  const after = baseState();
  after.people.push('Caio');
  after.notes[0].items.push({ id: 'remote' });
  const draft = makeDrafts({
    item: { dirty: true, noteId: 'n', type: 'pessoal', owner: 'Bia' },
    note: { dirty: true, payer: 'Ana' },
    editingItem: { noteId: 'n', itemId: 'i', type: 'pessoal', owner: 'Bia' },
    editingNote: { noteId: 'n', payer: 'Bia' },
    editingPerson: { original: 'Ana' }
  });
  return { before, after, draft };
}

function changedNote() {
  const before = baseState();
  const removed = baseState();
  const changed = baseState();
  removed.notes = [];
  changed.notes[0].payer = 'Bia';
  const draft = makeDrafts({ item: { dirty: true, noteId: 'n', type: 'rateio' } });
  return { before, removed, changed, draft };
}

function changedItem() {
  const before = baseState();
  const changed = baseState();
  const removed = baseState();
  changed.notes[0].items[0].value = '20';
  removed.notes[0].items = [];
  const draft = makeDrafts({ editingItem: { noteId: 'n', itemId: 'i', type: 'pessoal', owner: 'Bia' } });
  return { before, changed, removed, draft };
}

function removedReferences() {
  const before = baseState();
  const after = baseState();
  after.people = ['Ana'];
  const drafts = [
    makeDrafts({ item: { dirty: true, noteId: 'n', type: 'pessoal', owner: 'Bia' } }),
    makeDrafts({ note: { dirty: true, payer: 'Bia' } }),
    makeDrafts({ editingNote: { noteId: 'n', payer: 'Bia' } }),
    makeDrafts({ editingPerson: { original: 'Bia' } })
  ];
  return { before, after, drafts };
}

module.exports = { independentChanges, changedNote, changedItem, removedReferences };
