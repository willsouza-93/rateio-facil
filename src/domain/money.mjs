/* Monetary domain: every arithmetic value is an integer number of cents. */
export const MAX_ITEM_CENTS = 99_999_999_999; // R$ 999.999.999,99
const currency = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});

export function parseMoneyCents(value) {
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

export function money(cents) {
  if (!Number.isSafeInteger(cents)) throw new Error('Valor inválido em centavos.');
  return currency.format(cents / 100);
}

// Read existing signed/blank entries without losing historical data. New
// expenses use validateItem, which requires a nonnegative explicit amount.
export function itemCents(value) {
  if (typeof value === 'string' && value.trim() === '') return 0;
  if (typeof value === 'string' && value.trim().startsWith('-')) {
    const cents = parseMoneyCents(value.trim().slice(1));
    if (cents !== null) return -cents;
  }
  const cents = parseMoneyCents(value);
  if (cents === null) throw new Error('Valor armazenado inválido.');
  return cents;
}

export function splitCents(total, count) {
  if (!count) return [];
  const base = Math.floor(total / count);
  const remainder = total - base * count;
  // Stable order: the first participants receive the remaining cents.
  return Array.from({length: count}, (_, i) => base + (i < remainder ? 1 : 0));
}
