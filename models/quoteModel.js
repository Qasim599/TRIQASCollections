// MODEL: custom kit requests ("quotes").
const crypto = require('crypto');
const { load, save } = require('./store');
const { cl } = require('../utils/helpers');
const { saveImgs } = require('../services/imageService');

const list = () => load().quotes;

function create(body) {
  const d = load(), id = crypto.randomUUID();
  const r = { id, at: new Date().toISOString(), status: 'new', ...cl(body, ['name', 'contact', 'sport', 'quantity', 'colors', 'numbers', 'details']), images: saveImgs(body.images) };
  d.quotes.push(r); save(d); return r;
}

function setStatus(id, status) {
  const d = load(), r = d.quotes.find(x => x.id === id); if (!r) return { error: 'Not found', code: 404 };
  const st = String(status || '').slice(0, 30);
  r.status = st || r.status; save(d); return { quote: r };
}

module.exports = { list, create, setStatus };
