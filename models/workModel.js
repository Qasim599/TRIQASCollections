// MODEL: "Our work" gallery photos.
const crypto = require('crypto');
const { load, save } = require('./store');
const { saveImgs, rmImg } = require('../services/imageService');
const { PRODUCT_IMG_DIR } = require('../config');

const list = () => load().work || [];

function add(image, caption) {
  const d = load(), im = saveImgs([image], PRODUCT_IMG_DIR, 1); if (!im.length) return null;
  const w = { id: crypto.randomUUID(), image: im[0], caption: String(caption || '').slice(0, 200) };
  (d.work = d.work || []).push(w); save(d); return w;
}

function remove(id) {
  const d = load(), w = (d.work || []).find(x => x.id === id); if (w) rmImg(w.image);
  d.work = (d.work || []).filter(x => x.id !== id); save(d);
}

module.exports = { list, add, remove };
