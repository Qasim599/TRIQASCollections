// CONTROLLER: custom kit requests.
const quoteModel = require('../models/quoteModel');
const adminModel = require('../models/adminModel');
const mailService = require('../services/mailService');
const notifications = require('../services/notificationService');
const views = require('../views/emailViews');
const { base } = require('../utils/helpers');

const list = (q, s) => s.json(quoteModel.list());

async function create(q, s) {
  const r = quoteModel.create(q.body), id = r.id;
  const ownerTo = adminModel.getEmail() || mailService.user(), adminUrl = base(q) + '/admin.html', ref = id.slice(0, 8).toUpperCase();
  const em = (String(r.contact).match(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/) || [])[0];
  const sum = [['Name', r.name], ['Contact', r.contact], ['Sport', r.sport], ['Quantity', r.quantity], ['Colours', r.colors], ['Names/numbers', r.numbers], ['Details', r.details], ['Photos', r.images.length]];
  const o = views.quoteOwnerMail(r, ref, sum, adminUrl); notifications.mail(ownerTo, o.subject, o.text, o.html);
  if (em) { const c = views.quoteCustomerMail(r, ref, sum); notifications.mail(em, c.subject, c.text, c.html); }
  const notified = await notifications.notifyOwner(views.quoteWhatsApp(r, id));
  s.status(201).json({ ok: true, id, notified });
}

module.exports = { list, create };
