// A draft may be reapplied only to the same entity and valid references.
// Note item additions/deletions unrelated to the edited item are allowed.
export function canRebaseDrafts(previous, next, drafts) {
  const note = (state, id) => state.notes.find(n => n.id === id);
  const sameNote = id => {
    const before = note(previous, id), after = note(next, id);
    return Boolean(before && after && before.name === after.name && before.payer === after.payer);
  };
  const personExists = name => next.people.includes(name);
  if (drafts.item.dirty && (!sameNote(drafts.item.noteId) ||
      (drafts.item.type === 'pessoal' && !personExists(drafts.item.owner)))) return false;
  if (drafts.note.dirty && !personExists(drafts.note.payer)) return false;
  if (drafts.editingNote && (!sameNote(drafts.editingNote.noteId) ||
      !personExists(drafts.editingNote.payer))) return false;
  if (drafts.editingItem) {
    const {noteId,itemId,type,owner} = drafts.editingItem;
    if (!sameNote(noteId) || (type === 'pessoal' && !personExists(owner))) return false;
    const before = note(previous,noteId).items.find(i => i.id === itemId);
    const after = note(next,noteId).items.find(i => i.id === itemId);
    if (!before || !after || ['name','value','type','owner','notes'].some(key => before[key] !== after[key])) return false;
  }
  if (drafts.editingPerson && !personExists(drafts.editingPerson.original)) return false;
  return true;
}
