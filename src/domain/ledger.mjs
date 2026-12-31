import { parseMoneyCents } from './money.mjs';

export function validateItem(item, people) {
  const cents = parseMoneyCents(item.value);
  if (cents === null) return 'Informe um valor válido, não negativo, com até duas casas decimais.';
  if (!item.name.trim() && cents === 0) return 'Informe o nome de um item de valor zero.';
  if (!['rateio', 'pessoal'].includes(item.type)) return 'Destino inválido.';
  if (item.type === 'pessoal' && !people.includes(item.owner)) return 'Selecione o dono do item pessoal.';
  return null;
}

export function removeParticipant(notes, name) {
  return notes.filter(n => n.payer !== name).map(n => ({
    ...n, items: n.items.filter(i => i.type !== 'pessoal' || i.owner !== name)
  }));
}
