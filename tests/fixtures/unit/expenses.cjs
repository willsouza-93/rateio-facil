const makeItem = (id, value, type = 'rateio', owner = '') => ({
  id,
  name: id,
  value,
  type,
  owner,
  notes: ''
});

const makeNote = (id, payer, items) => ({ id, name: id, payer, items });

module.exports = { makeItem, makeNote };
