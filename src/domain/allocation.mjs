import { MAX_ITEM_CENTS, itemCents, splitCents } from './money.mjs';

export function allocateExpenses(notes, people) {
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
  const allocations = people.map((person, i) => {
    const sharedShare = shares[i], total = sharedShare + personal[person];
    return {person, total, personal: personal[person], sharedShare, alreadyPaid: paid[person]};
  });
  return {invoiceTotal, sharedTotal, shares, allocations, allItems};
}
