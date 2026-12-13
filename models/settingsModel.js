// MODEL: website texts (delivery, payment, FAQ, size chart) and the message sent for each order status.
const { load, save } = require('./store');
const { STATUS, MSG, DEFSET } = require('../config');

const msgOf = (d, st) => ((d.settings && d.settings.msgs) || {})[st] || MSG[st] || ('Status: ' + st);

function get() {
  const d = load();
  return { ...DEFSET, ...(d.settings || {}), msgs: Object.fromEntries(STATUS.map(k => [k, msgOf(d, k)])) };
}

function update(b = {}) {
  const d = load(), prev = d.settings || {};
  d.settings = Object.fromEntries(Object.keys(DEFSET).map(k => [k, String(b[k] ?? prev[k] ?? DEFSET[k]).slice(0, 6000)]));
  d.settings.msgs = Object.fromEntries(STATUS.map(k => [k, String((b.msgs || {})[k] ?? (prev.msgs || {})[k] ?? MSG[k]).slice(0, 600)]));
  save(d); return d.settings;
}

module.exports = { msgOf, get, update };
