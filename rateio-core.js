/* Monetary domain: every arithmetic value is an integer number of cents. */
(function (root) {
  'use strict';
  const MAX_ITEM_CENTS = 99_999_999_999; // R$ 999.999.999,99
  const currency = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});

  function parseMoneyCents(value) {
    if (typeof value !== 'string') return null;
    const text = value.trim().replace(/^R\$\s*/, '');
    let whole, fraction = '';
    if (/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(text)) {
      [whole, fraction = ''] = text.split(',');
      whole = whole.replace(/\./g, '');
    } else if (/^\d+\.\d{1,2}$/.test(text)) {
      [whole, fraction] = text.split('.');
    } else return null;
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return Number.isSafeInteger(cents) && cents <= MAX_ITEM_CENTS ? cents : null;
  }

  function money(cents) {
    if (!Number.isSafeInteger(cents)) throw new Error('Valor inválido em centavos.');
    return currency.format(cents / 100);
  }

  // Read existing signed/blank entries without losing historical data. New
  // expenses use validateItem, which requires a nonnegative explicit amount.
  function itemCents(value) {
    if (typeof value === 'string' && value.trim() === '') return 0;
    if (typeof value === 'string' && value.trim().startsWith('-')) {
      const cents = parseMoneyCents(value.trim().slice(1));
      if (cents !== null) return -cents;
    }
    const cents = parseMoneyCents(value);
    if (cents === null) throw new Error('Valor armazenado inválido.');
    return cents;
  }

  function validateItem(item, people) {
    const cents = parseMoneyCents(item.value);
    if (cents === null) return 'Informe um valor válido, não negativo, com até duas casas decimais.';
    if (!item.name.trim() && cents === 0) return 'Informe o nome de um item de valor zero.';
    if (!['rateio', 'pessoal'].includes(item.type)) return 'Destino inválido.';
    if (item.type === 'pessoal' && !people.includes(item.owner)) return 'Selecione o dono do item pessoal.';
    return null;
  }

  function splitCents(total, count) {
    if (!count) return [];
    const base = Math.floor(total / count);
    const remainder = total - base * count;
    // Stable order: the first participants receive the remaining cents.
    return Array.from({length: count}, (_, i) => base + (i < remainder ? 1 : 0));
  }

  function getSummary(notes, people) {
    const allItems = notes.flatMap(n => n.items.map(i => ({...i, noteId: n.id, noteName: n.name, payer: n.payer})));
    const personal = Object.fromEntries(people.map(p => [p, 0]));
    const paid = Object.fromEntries(people.map(p => [p, 0]));
    let invoiceTotal = 0, sharedTotal = 0, magnitude = 0;
    for (const i of allItems) {
      const value = itemCents(i.value);
      if (!Object.hasOwn(paid, i.payer)) throw new Error('Pagador inválido.');
      magnitude += Math.abs(value);
      // Keep arithmetic and currency formatting exact even for extreme totals.
      if (magnitude > MAX_ITEM_CENTS) throw new Error('Total acima do limite de R$ 999.999.999,99.');
      invoiceTotal += value;
      paid[i.payer] += value;
      if (i.type === 'rateio') sharedTotal += value;
      else if (i.type === 'pessoal' && Object.hasOwn(personal, i.owner)) personal[i.owner] += value;
      else throw new Error('Destino ou dono inválido.');
    }
    const shares = splitCents(sharedTotal, people.length);
    const settlements = people.map((person, i) => {
      const sharedShare = shares[i], total = sharedShare + personal[person];
      return {person, total, personal: personal[person], sharedShare, alreadyPaid: paid[person], balance: total - paid[person]};
    });
    return {invoiceTotal, sharedTotal, shares, settlements, allItems};
  }

  function getPaymentPlan(settlements) {
    const debtors = settlements.filter(s => s.balance > 0).map(s => ({person: s.person, amount: s.balance}));
    const creditors = settlements.filter(s => s.balance < 0).map(s => ({person: s.person, amount: -s.balance}));
    const plan = [];
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
      const amount = Math.min(debtors[i].amount, creditors[j].amount);
      plan.push({from: debtors[i].person, to: creditors[j].person, amount});
      debtors[i].amount -= amount;
      creditors[j].amount -= amount;
      if (!debtors[i].amount) i++;
      if (!creditors[j].amount) j++;
    }
    if (i !== debtors.length || j !== creditors.length) throw new Error('Saldo não conciliado.');
    return plan;
  }

  function removeParticipant(notes, name) {
    return notes.filter(n => n.payer !== name).map(n => ({
      ...n, items: n.items.filter(i => i.type !== 'pessoal' || i.owner !== name)
    }));
  }

  // Fail closed on malformed data instead of silently discarding it.
  function decodeState(raw) {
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
    getSummary(notes, people);
    return {people, notes, activeNoteId: noteIds.has(state.activeNoteId) ? state.activeNoteId : (notes[0]?.id ?? null),
      expandedNotes: Array.isArray(state.expandedNotes) ? state.expandedNotes.filter(id => noteIds.has(id)) : []};
  }

  // A draft may be reapplied only to the same entity and valid references.
  // Note item additions/deletions unrelated to the edited item are allowed.
  function canRebaseDrafts(previous, next, drafts) {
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

  const api = {MAX_ITEM_CENTS, parseMoneyCents, money, itemCents, validateItem, splitCents, getSummary, getPaymentPlan, removeParticipant, decodeState, canRebaseDrafts};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RateioCore = api;
})(globalThis);
