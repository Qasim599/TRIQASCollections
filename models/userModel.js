// MODEL: customer accounts and login sessions.
const crypto = require('crypto');
const { hashPw, okPw } = require('../utils/password');
const { sha } = require('../utils/helpers');
const { SESSION_MS } = require('../config');

const tokOf = q => (q.headers.authorization || '').replace(/^Bearer /, '');
const who = (q, d) => { const se = (d.sessions || {})[tokOf(q)]; if (!se || Date.now() - se.at > SESSION_MS) return null; const u = (d.users || []).find(x => x.id === se.uid); return u && u.verified !== false ? u : null; };
const pubU = u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', address: u.address || '', city: u.city || '', country: u.country || '' });
const findByEmail = (d, email) => (d.users || []).find(x => x.email === email);

function startSession(d, u) {
  const t = crypto.randomBytes(24).toString('hex'); d.sessions = d.sessions || {};
  for (const k of Object.keys(d.sessions)) if (Date.now() - d.sessions[k].at > SESSION_MS) delete d.sessions[k];
  d.sessions[t] = { uid: u.id, at: Date.now() }; return t;
}
const endSession = (d, token) => { if (d.sessions && d.sessions[token]) { delete d.sessions[token]; return true; } return false; };
const dropSessions = (d, uid, keep) => { for (const k of Object.keys(d.sessions || {})) if (d.sessions[k].uid === uid && k !== keep) delete d.sessions[k]; };

// An unverified account has never been usable, so a new sign-up with the same email simply replaces it.
function createOrReplace(d, { email, name, phone, password }) {
  d.users = d.users || [];
  let u = findByEmail(d, email);
  if (u && u.verified !== false) return { exists: true };
  const rec = { name, phone: String(phone || '').slice(0, 30), ...hashPw(password) };
  if (u) Object.assign(u, rec, { at: new Date().toISOString() });
  else { u = { id: crypto.randomUUID(), email, ...rec, at: new Date().toISOString() }; d.users.push(u); }
  return { user: u };
}
const activate = u => { u.verified = true; delete u.vt; delete u.vexp; };
function newVerifyToken(u) { const t = crypto.randomBytes(24).toString('hex'); u.vt = sha(t); u.vexp = Date.now() + 24 * 36e5; return t; }
function newResetToken(u) { const t = crypto.randomBytes(24).toString('hex'); u.rt = sha(t); u.rexp = Date.now() + 30 * 60e3; return t; }
const findByVerifyHash = (d, h) => (d.users || []).find(x => x.vt && x.vt === h);
const findByResetHash = (d, h) => (d.users || []).find(x => x.rt && x.rt === h);

module.exports = { tokOf, who, pubU, findByEmail, startSession, endSession, dropSessions, createOrReplace, activate, newVerifyToken, newResetToken, findByVerifyHash, findByResetHash, hashPw, okPw };
