// CONTROLLER: customer accounts (register, e-mail confirmation, login, password reset, profile).
const store = require('../models/store');
const userModel = require('../models/userModel');
const mailService = require('../services/mailService');
const notifications = require('../services/notificationService');
const { limited, failGuard } = require('../middleware/rateLimit');
const { sha, base, EMAILRE } = require('../utils/helpers');

const loginGuard = failGuard(); // 5 wrong passwords for one e-mail from one address lock login for 15 minutes

async function sendVerify(d, u, b) { // new one-time link, valid 24 hours; replaces any earlier one
  const t = userModel.newVerifyToken(u); store.save(d);
  return notifications.sendLinkMail(u.email, 'Confirm your email for TRIQAS', 'CONFIRM YOUR EMAIL', 'Hello ' + u.name + ',', 'Thanks for creating a TRIQAS account. Please confirm that this email address is yours.', 'Confirm my email', b + '/#/verify/' + t, 'This link works once, for 24 hours. If you did not create an account, ignore this email.');
}

async function register(q, s) {
  const b = q.body || {}, email = String(b.email || '').trim().toLowerCase(), name = String(b.name || '').trim().slice(0, 80), pw = String(b.password || '');
  if (limited('reg:' + q.ip)) return s.status(429).json({ error: 'Too many attempts. Please try again later.' });
  if (!name) return s.status(400).json({ error: 'Enter your name' });
  if (!EMAILRE.test(email)) return s.status(400).json({ error: 'Enter a valid email address' });
  if (pw.length < 8) return s.status(400).json({ error: 'Password must be at least 8 characters' });
  const d = store.load(), r = userModel.createOrReplace(d, { email, name, phone: b.phone, password: pw });
  if (r.exists) return s.status(409).json({ error: 'This email is already registered. Please log in.' });
  const u = r.user;
  if (!mailService.isOn()) { // no email service configured yet: cannot verify, so activate the account (set up Admin > Settings > Email setup to turn verification on)
    userModel.activate(u); const token = userModel.startSession(d, u); store.save(d);
    return s.status(201).json({ token, user: userModel.pubU(u), unverifiedMode: true });
  }
  u.verified = false; const sent = await sendVerify(d, u, base(q));
  s.status(201).json({ needsVerification: true, email, emailSent: sent });
}

// The link alone is not enough: the password chosen at sign-up must be entered too, so a stranger who registers with your email cannot get you to activate their account.
function verifyEmail(q, s) {
  const b = q.body || {}, h = sha(String(b.token || ''));
  if (limited('verify:' + q.ip, 20) || limited('verifyT:' + h, 8)) return s.status(429).json({ error: 'Too many attempts. Please try again later.' });
  const d = store.load(), u = userModel.findByVerifyHash(d, h);
  if (!u || u.vexp < Date.now()) return s.status(400).json({ error: 'This confirmation link is invalid or has expired. Request a new one.', expired: true });
  if (!userModel.okPw(u, b.password)) return s.status(400).json({ error: 'That is not the password for this account. Enter the password you chose when you registered.' });
  userModel.activate(u); const token = userModel.startSession(d, u); store.save(d); s.json({ token, user: userModel.pubU(u) });
}

function resendVerification(q, s) {
  const email = String((q.body || {}).email || '').trim().toLowerCase(), ok = { ok: true, message: 'If this account still needs confirming, a new link is on its way.' };
  if (limited('resend:' + q.ip, 5) || limited('resendE:' + email, 3)) return s.status(429).json({ error: 'Too many requests. Please try again in 15 minutes.' });
  const d = store.load(), u = userModel.findByEmail(d, email);
  if (u && u.verified === false && mailService.isOn()) sendVerify(d, u, base(q)).catch(() => {});
  s.json(ok);
}

function login(q, s) {
  const b = q.body || {}, email = String(b.email || '').trim().toLowerCase(), key = q.ip + '|' + email;
  if (loginGuard.isLocked(key)) return s.status(429).json({ error: 'Too many attempts. Please try again in 15 minutes.' });
  const d = store.load(), u = userModel.findByEmail(d, email);
  if (!u || !userModel.okPw(u, b.password)) { loginGuard.fail(key); return s.status(401).json({ error: 'Wrong email or password' }); }
  if (u.verified === false) return s.status(403).json({ error: 'Please confirm your email first. We sent you a link when you registered.', needsVerification: true, email });
  loginGuard.clear(key);
  const token = userModel.startSession(d, u); store.save(d); s.json({ token, user: userModel.pubU(u) });
}

// Forgot password: always the same answer, so nobody can use it to find out who has an account
function forgotPassword(q, s) {
  const email = String((q.body || {}).email || '').trim().toLowerCase();
  if (limited('forgot:' + q.ip, 6) || (email && limited('forgotE:' + email, 3))) return s.status(429).json({ error: 'Too many requests. Please try again in 15 minutes.' });
  if (!mailService.isOn()) return s.status(503).json({ error: 'Password reset by email is not available right now. Please contact us on WhatsApp.' });
  if (EMAILRE.test(email)) {
    const d = store.load(), u = userModel.findByEmail(d, email), b = base(q);
    if (u && u.verified === false) sendVerify(d, u, b).catch(() => {}); // must confirm the email first
    else if (u) {
      const t = userModel.newResetToken(u); store.save(d);
      notifications.sendLinkMail(u.email, 'Reset your TRIQAS password', 'PASSWORD RESET', 'Hello ' + u.name + ',', 'Someone asked to reset the password of your TRIQAS account. Use the button below to choose a new one.', 'Choose a new password', b + '/#/reset/' + t, 'The link works once, for 30 minutes. If this was not you, ignore this email and your password stays the same.').catch(() => {});
    }
  }
  s.json({ ok: true, message: 'If an account exists for that email, a reset link has been sent. It works for 30 minutes.' });
}

function resetPassword(q, s) {
  if (limited('pwreset:' + q.ip, 10)) return s.status(429).json({ error: 'Too many attempts. Please try again later.' });
  const b = q.body || {}, h = sha(String(b.token || '')), pw = String(b.password || ''), d = store.load(), u = userModel.findByResetHash(d, h);
  if (!u || u.rexp < Date.now()) return s.status(400).json({ error: 'This reset link is invalid or has expired. Request a new one.' });
  if (pw.length < 8) return s.status(400).json({ error: 'Password must be at least 8 characters' });
  Object.assign(u, userModel.hashPw(pw), { verified: true }); delete u.rt; delete u.rexp; delete u.vt; delete u.vexp; // opening the emailed link also proves the email is theirs
  userModel.dropSessions(d, u.id); store.save(d); s.json({ ok: true, email: u.email });
}

function logout(q, s) { const d = store.load(); if (userModel.endSession(d, userModel.tokOf(q))) store.save(d); s.json({ ok: true }); }

function me(q, s) { const u = userModel.who(q, store.load()); u ? s.json(userModel.pubU(u)) : s.status(401).json({ error: 'Please log in' }); }

function updateMe(q, s) {
  const d = store.load(), u = userModel.who(q, d); if (!u) return s.status(401).json({ error: 'Please log in' });
  const b = q.body || {}, name = String(b.name || '').trim().slice(0, 80); if (!name) return s.status(400).json({ error: 'Enter your name' });
  Object.assign(u, { name, phone: String(b.phone || '').slice(0, 30), address: String(b.address || '').slice(0, 200), city: String(b.city || '').slice(0, 60), country: String(b.country || '').slice(0, 60) });
  store.save(d); s.json(userModel.pubU(u));
}

function changePassword(q, s) {
  const d = store.load(), u = userModel.who(q, d); if (!u) return s.status(401).json({ error: 'Please log in' });
  const b = q.body || {}; if (limited('pw:' + u.id)) return s.status(429).json({ error: 'Too many attempts. Please try again later.' });
  if (!userModel.okPw(u, b.old)) return s.status(400).json({ error: 'Current password is wrong' });
  if (String(b.password || '').length < 8) return s.status(400).json({ error: 'New password must be at least 8 characters' });
  Object.assign(u, userModel.hashPw(String(b.password))); userModel.dropSessions(d, u.id, userModel.tokOf(q)); store.save(d); s.json({ ok: true });
}

module.exports = { register, verifyEmail, resendVerification, login, forgotPassword, resetPassword, logout, me, updateMe, changePassword };
