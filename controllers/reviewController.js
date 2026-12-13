// CONTROLLER: product reviews.
const reviewModel = require('../models/reviewModel');
const adminModel = require('../models/adminModel');
const mailService = require('../services/mailService');
const notifications = require('../services/notificationService');
const views = require('../views/emailViews');
const { limited } = require('../middleware/rateLimit');
const { base } = require('../utils/helpers');

const listPublic = (q, s) => s.json(reviewModel.approved());
const listAll = (q, s) => s.json(reviewModel.all());

function create(q, s) {
  const b = q.body || {}; if (b.website) return s.json({ ok: true }); // hidden field: bots fill it in
  if (limited('review:' + q.ip)) return s.status(429).json({ error: 'Too many reviews. Please try again later.' });
  const r = reviewModel.create(b); if (r.error) return s.status(400).json({ error: r.error });
  const m = views.reviewMail(r.review, base(q) + '/admin.html'); notifications.mail(adminModel.getEmail() || mailService.user(), m.subject, m.text, m.html);
  s.status(201).json({ ok: true, message: 'Thank you! Your review will appear after we approve it.' });
}

const approve = (q, s) => { const r = reviewModel.setApproved(q.params.id, q.body.approved); r ? s.json(r) : s.status(404).json({ error: 'Not found' }); };
const remove = (q, s) => { reviewModel.remove(q.params.id); s.json({ ok: true }); };

module.exports = { listPublic, listAll, create, approve, remove };
