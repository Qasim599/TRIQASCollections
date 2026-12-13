// Password hashing (scrypt + random salt). Used for customer accounts and for the admin password.
const crypto = require('crypto');

const hashPw = (pw, salt = crypto.randomBytes(16).toString('hex')) => ({ salt, hash: crypto.scryptSync(String(pw), salt, 64).toString('hex') });
const okPw = (rec, pw) => { try { return crypto.timingSafeEqual(Buffer.from(rec.hash, 'hex'), crypto.scryptSync(String(pw), rec.salt, 64)); } catch { return false; } };

module.exports = { hashPw, okPw };
