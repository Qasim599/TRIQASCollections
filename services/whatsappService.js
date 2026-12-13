// WhatsApp alert to the owner. Needs ONE of: CALLMEBOT_KEY (free, callmebot.com) or WA_TOKEN + WA_PHONE_ID (Meta WhatsApp Cloud API).
const { OWNER } = require('../config');

async function notifyOwner(text) {
  try {
    if (process.env.CALLMEBOT_KEY) { const r = await fetch('https://api.callmebot.com/whatsapp.php?phone=' + OWNER + '&text=' + encodeURIComponent(text) + '&apikey=' + encodeURIComponent(process.env.CALLMEBOT_KEY)); return r.ok; }
    if (process.env.WA_TOKEN && process.env.WA_PHONE_ID) { const r = await fetch('https://graph.facebook.com/v19.0/' + process.env.WA_PHONE_ID + '/messages', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.WA_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: OWNER, type: 'text', text: { body: text } }) }); return r.ok; }
  } catch (e) { console.error('WhatsApp alert failed:', e.message); }
  return false;
}

module.exports = { notifyOwner };
