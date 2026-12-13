// Small helpers shared by models, controllers and views.
const crypto = require('crypto');

const cl = (o, keys) => Object.fromEntries(keys.map(k => [k, String(o && o[k] != null ? o[k] : '').slice(0, 500)]));
const same = (a, b) => { a = Buffer.from(a); b = Buffer.from(b); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const num = (v, lo, hi) => Math.min(Math.max(Number(v) || 0, lo), hi);
const eh = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EMAILRE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Public address of the site, used in e-mailed links. Set BASE_URL=https://yourdomain.com on your host.
const base = q => String(process.env.BASE_URL || (q.protocol + '://' + q.get('host'))).replace(/\/$/, '');

module.exports = { cl, same, sha, num, eh, EMAILRE, base };
