// MODEL: orders (validation, pricing, status workflow, status history and the admin summary).
const crypto = require('crypto');
const { load, save } = require('./store');
const { cl, EMAILRE } = require('../utils/helpers');
const productModel = require('./productModel');
const settingsModel = require('./settingsModel');
const { STATUS, DEFSIZES } = require('../config');

const PENDING = ['Placed', 'Confirmed'], IN_PROGRESS = ['In production', 'Shipped'], COMPLETED = ['Delivered'];

// Checks every cart line (product, size, colour, quantity), applies the minimum order quantity and bulk prices.
function buildItems(products, rawItems) {
  const items = [];
  for (const i of (Array.isArray(rawItems) ? rawItems.slice(0, 100) : [])) {
    if (!i) continue;
    const p = products.find(x => x.name === i.name); if (!p) continue; // product was removed: skip it
    const qty = Math.min(Math.max(parseInt(i.qty) || 0, 0), 1000), size = String(i.size || '').trim().slice(0, 20), color = String(i.color || '').trim().slice(0, 40);
    if (!size || !(p.sizes && p.sizes.length ? p.sizes : DEFSIZES).includes(size)) return { error: 'Choose a valid size for ' + p.name };
    if (!color) return { error: 'Choose a colour for ' + p.name };
    if (qty < 1) return { error: 'Enter a quantity for ' + p.name };
    items.push({ name: p.name, size, color, qty, price: productModel.eff(p) });
  }
  if (!items.length) return { error: 'Your cart is empty' };
  const tq = {}; items.forEach(i => { tq[i.name] = (tq[i.name] || 0) + i.qty; });
  for (const n of Object.keys(tq)) {
    const p = products.find(x => x.name === n);
    if (tq[n] < (p.moq || 1)) return { error: 'Minimum order for ' + n + ' is ' + p.moq + ' pieces' };
    items.forEach(i => { if (i.name === n) i.price = productModel.unit(p, tq[n]); });
  }
  return { items };
}

// The server now checks the delivery details itself (before, only the browser form did).
function cleanDelivery(raw) {
  const dl = cl(raw, ['name', 'phone', 'email', 'address', 'city', 'country', 'notes']);
  for (const k of ['name', 'phone', 'email', 'address', 'city', 'country']) dl[k] = dl[k].trim();
  if (!dl.name) return { error: 'Please enter your name.' };
  if (!dl.phone) return { error: 'Please enter your contact number.' };
  if (!EMAILRE.test(dl.email)) return { error: 'Please enter a valid email address.' };
  if (!dl.address) return { error: 'Please enter your delivery address.' };
  if (!dl.city) return { error: 'Please enter your city.' };
  if (!dl.country) return { error: 'Please enter your country.' };
  return { delivery: dl };
}

function create(user, body) {
  const d = load(), built = buildItems(d.products, body.items); if (built.error) return built;
  const cd = cleanDelivery(body.delivery); if (cd.error) return cd;
  const at = new Date().toISOString();
  const order = {
    id: 'TQ-' + crypto.randomBytes(3).toString('hex').toUpperCase(), at, status: 'Placed', userId: user.id,
    items: built.items, total: built.items.reduce((a, i) => a + i.price * i.qty, 0), delivery: cd.delivery,
    history: [{ status: 'Placed', at }]
  };
  d.orders.push(order); save(d); return { order };
}

const list = () => load().orders;
const find = id => load().orders.find(x => x.id === id);
const listForUser = uid => load().orders.filter(o => o.userId === uid).map(o => ({ id: o.id, at: o.at, status: o.status, total: o.total, items: o.items })).reverse();

function track(id) {
  const d = load(), o = d.orders.find(x => x.id === String(id).toUpperCase()); if (!o) return null;
  return { id: o.id, status: o.status, at: o.at, message: settingsModel.msgOf(d, o.status), history: o.history || [{ status: o.status, at: o.at }] };
}

// Changes the status and keeps a history of every change (who/when is visible to the customer on the Track page).
function setStatus(id, status) {
  const d = load(), o = d.orders.find(x => x.id === id); if (!o) return { error: 'Not found', code: 404 };
  const st = String(status || '').slice(0, 30);
  if (!STATUS.includes(st)) return { error: 'Invalid status', code: 400 };
  const was = o.status, changed = st !== was;
  if (changed) {
    o.history = o.history && o.history.length ? o.history : [{ status: was, at: o.at }];
    o.history.push({ status: st, at: new Date().toISOString() });
    o.status = st;
  }
  save(d); return { order: o, changed };
}

// Quick overview for the admin dashboard: how many orders are pending, in progress, completed or cancelled, and the sales total.
function summary() {
  const orders = list(), count = set => orders.filter(o => set.includes(o.status)).length;
  const byStatus = Object.fromEntries(STATUS.map(s => [s, orders.filter(o => o.status === s).length]));
  const revenue = Math.round(orders.filter(o => o.status !== 'Cancelled').reduce((a, o) => a + (Number(o.total) || 0), 0) * 100) / 100;
  return { total: orders.length, pending: count(PENDING), inProgress: count(IN_PROGRESS), completed: count(COMPLETED), cancelled: count(['Cancelled']), revenue, byStatus };
}

module.exports = { buildItems, cleanDelivery, create, list, find, listForUser, track, setStatus, summary };
