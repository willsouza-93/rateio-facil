import { itemCents } from '../domain/money.mjs';
import { allocateExpenses } from '../domain/allocation.mjs';

// Fail closed on malformed data instead of silently discarding it.
export function decodeState(raw) {
  if (raw === null) return {people: [], notes: [], activeNoteId: null, expandedNotes: []};
  const state = JSON.parse(raw);
  const invalid = () => { throw new Error('Estrutura de dados inválida.'); };
  if (!state || !Array.isArray(state.people) || !Array.isArray(state.notes)) invalid();
  const people = state.people;
  if (people.some(p => typeof p !== 'string' || !p.trim()) ||
      new Set(people.map(p => p.toLowerCase())).size !== people.length) invalid();
  const noteIds = new Set(), itemIds = new Set();
  const notes = state.notes.map(n => {
    if (!n || typeof n.id !== 'string' || !n.id || noteIds.has(n.id) ||
        typeof n.name !== 'string' || !people.includes(n.payer) || !Array.isArray(n.items)) invalid();
    noteIds.add(n.id);
    return {...n, items: n.items.map(i => {
      if (!i || typeof i.id !== 'string' || !i.id || itemIds.has(i.id) ||
          typeof i.name !== 'string' || typeof i.value !== 'string' ||
          typeof i.notes !== 'string' || !['rateio', 'pessoal'].includes(i.type) ||
          (i.type === 'pessoal' && !people.includes(i.owner))) invalid();
      itemIds.add(i.id);
      itemCents(i.value);
      return {...i, owner: i.type === 'rateio' ? '' : i.owner};
    })};
  });
  allocateExpenses(notes, people);
  return {people, notes, activeNoteId: noteIds.has(state.activeNoteId) ? state.activeNoteId : (notes[0]?.id ?? null),
    expandedNotes: Array.isArray(state.expandedNotes) ? state.expandedNotes.filter(id => noteIds.has(id)) : []};
}
