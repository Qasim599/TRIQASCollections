// MODEL: products (catalogue data, validation and pricing rules).
const crypto = require('crypto');
const { load, save } = require('./store');
const { cl, num } = require('../utils/helpers');
const { saveImgs, rmImg } = require('../services/imageService');
const { PRODUCT_IMG_DIR } = require('../config');

// Price after the product discount.
const eff = p => Math.round(p.price * (100 - (p.discount || 0))) / 100;
// Price per piece for a given quantity (bulk price tiers such as "10:28, 50:25").
const unit = (p, q) => { let u = eff(p); for (const t of (p.tiers || [])) if (q >= t.min && t.price < u) u = t.price; return u; };

const tiersOf = v => String(v || '').split(',').map(x => x.split(':').map(y => Number(y.trim()))).filter(([m, p]) => m > 0 && p > 0 && isFinite(m) && isFinite(p)).map(([min, price]) => ({ min: Math.floor(min), price })).sort((a, b) => a.min - b.min).slice(0, 6);

// Turns the form data sent by the admin page into a clean product record.
const parse = b => ({
  moq: Math.round(num(b.moq, 1, 10000)), tiers: tiersOf(b.tiers),
  colors: String(b.colors || '').split(',').map(x => x.trim().slice(0, 30)).filter(Boolean).slice(0, 20),
  ...cl(b, ['name', 'category', 'sub', 'color', 'fabric', 'desc', 'gsm', 'printing']),
  price: num(b.price, 0, 1e6), discount: Math.round(num(b.discount, 0, 90)),
  sizes: String(b.sizes || '').split(',').map(x => x.trim()).filter(Boolean)
});

// The price is checked on the RAW value: text, empty, zero and negative prices are rejected (they used to be silently saved as $0).
const priceOk = raw => { const s = String(raw ?? '').trim(); const n = Number(s); return s !== '' && isFinite(n) && n > 0 && n <= 1e6; };
const validate = (raw, p) =>
  !p.name.trim() ? 'Name is required'
  : !priceOk(raw.price) ? 'Please enter a valid product price.'
  : !p.sizes.length ? 'Add at least one size (for example S,M,L,XL)'
  : !p.color.trim() ? 'Add the main colour'
  : p.moq < 1 ? 'Minimum order quantity must be at least 1' : '';

const list = () => load().products;
const findByName = (d, name) => d.products.find(x => x.name === name);

function create(body) {
  const d = load(), p0 = parse(body), error = validate(body, p0); if (error) return { error, code: 400 };
  const p = { id: crypto.randomUUID(), ...p0, images: saveImgs(body.images, PRODUCT_IMG_DIR, 8) };
  d.products.push(p); save(d); return { product: p };
}

function update(id, body) {
  const d = load(), p = d.products.find(x => x.id === id); if (!p) return { error: 'Not found', code: 404 };
  const p0 = parse(body), error = validate(body, p0); if (error) return { error, code: 400 };
  const old = p.images || [], keep = (Array.isArray(body.keep) ? body.keep : []).filter(n => old.includes(n));
  const add = saveImgs(body.images, PRODUCT_IMG_DIR, 8 - keep.length);
  old.filter(n => !keep.includes(n)).forEach(rmImg);
  Object.assign(p, p0, { images: [...keep, ...add] }); save(d); return { product: p };
}

function remove(id) {
  const d = load(), p = d.products.find(x => x.id === id);
  (p && p.images || []).forEach(rmImg);
  d.products = d.products.filter(x => x.id !== id); save(d);
}

module.exports = { eff, unit, parse, validate, priceOk, list, findByName, create, update, remove };
