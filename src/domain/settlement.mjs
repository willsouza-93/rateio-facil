import { allocateExpenses } from './allocation.mjs';

// A positive balance is owed; a negative balance is a credit (legacy contract).
export function getSummary(notes, people) {
  const { invoiceTotal, sharedTotal, shares, allocations, allItems } = allocateExpenses(notes, people);
  const settlements = allocations.map(allocation => ({
    ...allocation,
    balance: allocation.total - allocation.alreadyPaid
  }));
  return {invoiceTotal, sharedTotal, shares, settlements, allItems};
}

export function getPaymentPlan(settlements) {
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
