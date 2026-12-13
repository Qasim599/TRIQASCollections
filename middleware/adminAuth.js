// Protects admin routes. Admin sign-in = email + password, sent in the x-admin-email / x-admin-token headers.
// 5 wrong attempts from one address lock admin sign-in for 15 minutes.
const adminModel = require('../models/adminModel');
const { failGuard } = require('./rateLimit');

const guard = failGuard();
const LOCKMSG = { error: 'Too many wrong attempts. Try again in 15 minutes.' };
const adminOk = q => adminModel.verifyPassword(q.get('x-admin-token') || '') && adminModel.emailMatches(q.get('x-admin-email'));
const admin = (q, s, n) => guard.isLocked(q.ip) ? s.status(429).json(LOCKMSG) : adminOk(q) ? n() : (guard.fail(q.ip), s.status(401).json({ error: 'Unauthorized' }));

module.exports = { admin, adminGuard: guard, LOCKMSG };
