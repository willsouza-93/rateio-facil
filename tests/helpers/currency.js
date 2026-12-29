const brl = value => new RegExp('R\\$\\s*' + value.replace('.', '\\.'));

module.exports = { brl };
