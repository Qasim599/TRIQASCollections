// Rate limiting and account lockout.
const { MAX_FAILED_LOGINS, LOCK_MS } = require('../config');

// General limiter: every call counts. Returns true when the caller has made too many calls in 15 minutes.
const tries = new Map();
const limited = (k, max = 8) => { const n = Date.now(), a = (tries.get(k) || []).filter(t => n - t < 15 * 60e3); tries.set(k, a); if (a.length >= max) return true; a.push(n); return false; };

// Lockout for sign-in: only WRONG passwords count. After MAX_FAILED_LOGINS (5) wrong tries the key is locked for 15 minutes.
function failGuard(max = MAX_FAILED_LOGINS, windowMs = LOCK_MS) {
  const m = new Map(), recent = k => (m.get(k) || []).filter(t => Date.now() - t < windowMs);
  return {
    isLocked: k => recent(k).length >= max,
    fail: k => { const a = recent(k); a.push(Date.now()); m.set(k, a); },
    clear: k => { m.delete(k); }
  };
}

module.exports = { limited, failGuard };
