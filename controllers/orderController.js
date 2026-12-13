// CONTROLLER: orders (customer checkout, tracking, history) and the admin order tools.
const store = require('../models/store');
const orderModel = require('../models/orderModel');
const quoteModel = require('../models/quoteModel');
const userModel = require('../models/userModel');
const mailService = require('../services/mailService');
const notifications = require('../services/notificationService');
const views = require('../views/emailViews');
const { base } = require('../utils/helpers');

const track = (q, s) => { const t = orderModel.track(q.params.id); t ? s.json(t) : s.status(404).json({ error: 'Order not found' }); };

function create(q, s) {
  const me = userModel.who(q, store.load());
  if (!me) return s.status(401).json({ error: 'Please log in or create an account to place an order.' });
  const r = orderModel.create(me, q.body || {}); if (r.error) return s.status(400).json({ error: r.error });
  const o = r.order;
  notifications.notifyOwner(views.newOrderText(o, false));         // WhatsApp alert to the owner
  notifications.notifyCustomer(base(q), o.id);                      // "order received" e-mail to the customer
  notifications.mail(mailService.user(), 'New order ' + o.id, views.newOrderText(o, true)); // copy to the shop e-mail
  s.status(201).json({ ok: true, id: o.id, total: o.total });
}

function myOrders(q, s) {
  const u = userModel.who(q, store.load()); if (!u) return s.status(401).json({ error: 'Please log in' });
  s.json(orderModel.listForUser(u.id));
}

const listAll = (q, s) => s.json(orderModel.list());
const summary = (q, s) => s.json(orderModel.summary());

// PATCH /api/orders/:id or /api/quotes/:id  { status }
async function updateStatus(q, s) {
  const col = q.params.col;
  if (!['orders', 'quotes'].includes(col)) return s.status(404).json({ error: 'Not found' });
  if (col === 'quotes') { const r = quoteModel.setStatus(q.params.id, q.body.status); return r.error ? s.status(r.code).json({ error: r.error }) : s.json(r.quote); }
  const r = orderModel.setStatus(q.params.id, q.body.status); if (r.error) return s.status(r.code).json({ error: r.error });
  if (r.changed) { const m = await notifications.notifyCustomer(base(q), r.order.id); return s.json({ ...orderModel.find(r.order.id), emailResult: m }); }
  s.json(r.order);
}

const resend = async (q, s) => s.json(await notifications.notifyCustomer(base(q), q.params.id));

module.exports = { track, create, myOrders, listAll, summary, updateStatus, resend };
