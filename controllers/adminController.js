// CONTROLLER: admin sign-in, password reset, e-mail setup and private uploads.
const crypto = require('crypto');
const adminModel = require('../models/adminModel');
const mailService = require('../services/mailService');
const views = require('../views/emailViews');
const { adminGuard, LOCKMSG } = require('../middleware/adminAuth');
const { limited } = require('../middleware/rateLimit');
const { sha, same, base, EMAILRE } = require('../utils/helpers');
const { UPLOAD_DIR } = require('../config');

const resets = new Map(); // sha256(token) -> expiry (reset links work once, for 30 minutes)

const authInfo = (q, s) => s.json({ emailRequired: !!adminModel.getEmail() });

function auth(q, s) {
  if (adminGuard.isLocked(q.ip)) return s.status(429).json(LOCKMSG);
  const ok = adminModel.verifyPassword(q.body.token) && adminModel.emailMatches(q.body.email);
  if (!ok) { adminGuard.fail(q.ip); return s.status(401).json({ error: adminModel.getEmail() ? 'Wrong email or password' : 'Wrong password' }); }
  s.json({ ok: true });
}

async function resetRequest(q, s) {
  if (limited('adminreset:' + q.ip)) return s.status(429).json({ error: 'Too many requests. Please try again later.' });
  if (process.env.ADMIN_TOKEN) return s.status(409).json({ error: 'The password is set by the ADMIN_TOKEN variable on your host. Change it there.' });
  if (!adminModel.getEmail()) return s.status(400).json({ error: 'No admin email is set yet, so a reset link cannot be sent. Open admin-login.json on the server to change the password.' });
  if (!mailService.isOn()) return s.status(400).json({ error: 'Email is not set up on the server, so a reset link cannot be sent. Open admin-login.json on the server to change the password.' });
  const email = String(q.body.email || '').trim().toLowerCase();
  if (email && same(email, adminModel.getEmail())) {
    const t = crypto.randomBytes(24).toString('hex'); resets.set(sha(t), Date.now() + 30 * 60e3);
    const m = views.adminResetMail(base(q) + '/admin.html?reset=' + t);
    await mailService.mail(adminModel.getEmail(), m.subject, m.text, m.html);
  }
  s.json({ ok: true, message: 'If that is the admin email, a reset link has been sent to it. It works for 30 minutes.' });
}

function reset(q, s) {
  if (limited('adminresetuse:' + q.ip)) return s.status(429).json({ error: 'Too many attempts. Please try again later.' });
  if (process.env.ADMIN_TOKEN) return s.status(409).json({ error: 'The password is set by the ADMIN_TOKEN variable on your host. Change it there.' });
  const h = sha(String(q.body.token || '')), exp = resets.get(h), pw = String(q.body.password || '');
  if (!exp || exp < Date.now()) return s.status(400).json({ error: 'This reset link is invalid or has expired. Request a new one.' });
  if (pw.length < 8) return s.status(400).json({ error: 'Password must be at least 8 characters' });
  adminModel.update({ password: pw }); resets.delete(h); adminGuard.clear(q.ip); s.json({ ok: true, email: adminModel.getEmail() });
}

const getLogin = (q, s) => s.json({ email: adminModel.getEmail(), emailFromEnv: !!process.env.ADMIN_EMAIL, passwordFromEnv: !!process.env.ADMIN_TOKEN });

function putLogin(q, s) {
  const b = q.body || {}, email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
  if (email && process.env.ADMIN_EMAIL) return s.status(409).json({ error: 'The admin email is set by the ADMIN_EMAIL variable on your host. Change it there.' });
  if (pw && process.env.ADMIN_TOKEN) return s.status(409).json({ error: 'The password is set by the ADMIN_TOKEN variable on your host. Change it there.' });
  if (email && !EMAILRE.test(email)) return s.status(400).json({ error: 'Enter a full email address like name@gmail.com' });
  if (pw && pw.length < 8) return s.status(400).json({ error: 'Password must be at least 8 characters' });
  adminModel.update({ email, password: pw }); s.json({ ok: true, email: adminModel.getEmail() });
}

const getEmailSettings = (q, s) => s.json({ user: mailService.user(), hasPass: mailService.hasPass(), on: mailService.isOn() });

function putEmailSettings(q, s) {
  const u = String(q.body.user || '').trim().slice(0, 100); if (!EMAILRE.test(u)) return s.status(400).json({ error: 'Enter a full email address like name@gmail.com' });
  mailService.saveSettings(u, q.body.pass); s.json({ ok: true, user: mailService.user(), hasPass: mailService.hasPass() });
}

async function testEmail(q, s) { const ok = await mailService.mail(mailService.user(), 'TRIQAS test email', 'Your TRIQAS website can send emails.'); s.json({ ok, to: mailService.user(), error: ok ? '' : mailService.lastError() }); }

// Custom-kit photos are private: only the admin can open them.
function upload(q, s) { if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(q.params.name)) return s.status(404).end(); s.sendFile(q.params.name, { root: UPLOAD_DIR }, e => e && s.status(404).end()); }

module.exports = { authInfo, auth, resetRequest, reset, getLogin, putLogin, getEmailSettings, putEmailSettings, testEmail, upload };
