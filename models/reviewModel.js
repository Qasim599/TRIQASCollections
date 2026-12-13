// MODEL: product reviews. Customers submit them; they are shown only after the admin approves them.
const crypto = require('crypto');
const { load, save } = require('./store');

const approved = () => (load().reviews || []).filter(r => r.approved).map(({ id, product, name, rating, text, at }) => ({ id, product, name, rating, text, at }));
const all = () => (load().reviews || []).slice().reverse();

function create(b) {
  const d = load(), product = String(b.product || ''), name = String(b.name || '').trim().slice(0, 60), text = String(b.text || '').trim().slice(0, 1000), rating = Math.round(Number(b.rating));
  if (!d.products.some(p => p.name === product)) return { error: 'Product not found' };
  if (!name) return { error: 'Enter your name' };
  if (!(rating >= 1 && rating <= 5)) return { error: 'Choose a star rating' };
  if (text.length < 5) return { error: 'Write a few words about the product' };
  const r = { id: crypto.randomUUID(), product, name, rating, text, at: new Date().toISOString(), approved: false };
  (d.reviews = d.reviews || []).push(r); save(d); return { review: r };
}

function setApproved(id, approvedFlag) {
  const d = load(), r = (d.reviews || []).find(x => x.id === id); if (!r) return null;
  r.approved = !!approvedFlag; save(d); return r;
}

function remove(id) { const d = load(); d.reviews = (d.reviews || []).filter(x => x.id !== id); save(d); }

module.exports = { approved, all, create, setApproved, remove };
