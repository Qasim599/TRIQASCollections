// CONTROLLER: products (customers read, admin changes).
const productModel = require('../models/productModel');

const list = (q, s) => s.json(productModel.list());
const create = (q, s) => { const r = productModel.create(q.body); r.error ? s.status(r.code).json({ error: r.error }) : s.status(201).json(r.product); };
const update = (q, s) => { const r = productModel.update(q.params.id, q.body); r.error ? s.status(r.code).json({ error: r.error }) : s.json(r.product); };
const remove = (q, s) => { productModel.remove(q.params.id); s.json({ ok: true }); };

module.exports = { list, create, update, remove };
