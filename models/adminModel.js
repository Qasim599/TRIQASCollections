// MODEL: the admin account (email + password). The password is stored only as a salted scrypt hash.
// Env variables ADMIN_EMAIL / ADMIN_TOKEN override the file and are never written to it.
const fs = require('fs'), crypto = require('crypto');
const { ADMIN_FILE } = require('../config');
const { same, sha } = require('../utils/helpers');
const { hashPw, okPw } = require('../utils/password');

let rec = {};                 // { email, salt, hash }
const checked = new Set();    // sha256 of passwords already verified, so scrypt does not run on every admin request

const persist = () => fs.writeFileSync(ADMIN_FILE, JSON.stringify({ email: rec.email || '', salt: rec.salt || '', hash: rec.hash || '' }, null, 2));

function init() {
  try { rec = JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8')); } catch { rec = {}; }
  let changed = false, generated = '';
  if (rec.password) { Object.assign(rec, hashPw(String(rec.password))); delete rec.password; changed = true; } // older versions saved the plain password: hash it now
  if (!rec.hash && !process.env.ADMIN_TOKEN) { generated = crypto.randomBytes(6).toString('hex'); Object.assign(rec, hashPw(generated)); changed = true; }
  if (changed || (!fs.existsSync(ADMIN_FILE) && !process.env.ADMIN_TOKEN)) persist();
  console.log('Admin sign-in: ' + (getEmail() ? 'email ' + getEmail() : 'no admin email set yet (set it in Admin > Settings > Admin login)') + '; password is ' + (process.env.ADMIN_TOKEN ? 'set by the ADMIN_TOKEN variable' : 'stored as a hash in ' + ADMIN_FILE));
  if (generated) console.log('First start: your admin password is  ' + generated + '  (shown only once - change it in Admin > Settings > Admin login)');
}

const getEmail = () => String(process.env.ADMIN_EMAIL || rec.email || '').trim().toLowerCase();

function verifyPassword(pw) {
  pw = String(pw ?? '');
  if (process.env.ADMIN_TOKEN) return same(pw, String(process.env.ADMIN_TOKEN).trim());
  if (!rec.hash) return false;
  const k = sha(pw); if (checked.has(k)) return true;
  if (!okPw(rec, pw)) return false;
  checked.add(k); return true;
}
const emailMatches = e => !getEmail() || same(String(e || '').trim().toLowerCase(), getEmail());

function update({ email, password }) {
  if (email) rec.email = email;
  if (password) { Object.assign(rec, hashPw(password)); checked.clear(); }
  persist();
}

module.exports = { init, getEmail, verifyPassword, emailMatches, update };
