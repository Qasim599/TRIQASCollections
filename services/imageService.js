// Saves and removes uploaded photos. Only real JPG / PNG / WebP files under 2 MB are accepted.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { UPLOAD_DIR, PRODUCT_IMG_DIR } = require('../config');

function saveImgs(arr, dir = UPLOAD_DIR, max = 5) {
  const out = [];
  for (const x of (Array.isArray(arr) ? arr.slice(0, Math.max(max, 0)) : [])) {
    const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(x)); if (!m) continue;
    const b = Buffer.from(m[2], 'base64'); if (b.length > 2e6) continue;
    const ok = (m[1] === 'jpeg' && b[0] === 0xFF && b[1] === 0xD8) || (m[1] === 'png' && b.slice(1, 4).toString() === 'PNG') || (m[1] === 'webp' && b.slice(0, 4).toString() === 'RIFF');
    if (!ok) continue;
    const n = crypto.randomUUID() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]); fs.writeFileSync(path.join(dir, n), b); out.push(n);
  }
  return out;
}
const rmImg = n => { if (/^[a-f0-9-]+\.(jpg|png|webp)$/.test(n)) fs.unlink(path.join(PRODUCT_IMG_DIR, n), () => {}); };

module.exports = { saveImgs, rmImg };
