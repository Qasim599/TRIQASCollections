// Sends the e-mails / WhatsApp alerts that follow an action (order placed, status changed, link e-mails).
const mailService = require('./mailService');
const { notifyOwner } = require('./whatsappService');
const views = require('../views/emailViews');
const store = require('../models/store');
const settingsModel = require('../models/settingsModel');
const { EMAILRE } = require('../utils/helpers');

// E-mails the customer about the order's current status and remembers the result on the order.
async function notifyCustomer(b, id) {
  const d0 = store.load(), o0 = d0.orders.find(x => x.id === id); if (!o0) return { ok: false, error: 'Order not found' };
  const to = o0.delivery && o0.delivery.email; let ok = false, error = '';
  if (!EMAILRE.test(to || '')) error = 'This customer did not give an email address.';
  else { const m = views.orderMail(o0, settingsModel.msgOf(d0, o0.status), b); ok = await mailService.mail(to, m.subject, m.text, m.html); if (!ok) error = mailService.lastError(); }
  const d = store.load(), o = d.orders.find(x => x.id === id); if (o) { o.mail = { status: o.status, ok, error, to: to || '', at: new Date().toISOString() }; store.save(d); }
  return { ok, error, to: to || '' };
}

// One-button e-mail (confirm address / reset password).
const sendLinkMail = (to, subject, kicker, heading, intro, btnText, link, note) => {
  const m = views.linkMail(kicker, heading, intro, btnText, link, note);
  return mailService.mail(to, subject, m.text, m.html);
};

module.exports = { notifyCustomer, sendLinkMail, notifyOwner, mail: mailService.mail };
