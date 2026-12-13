// VIEW: the HTML / text of every e-mail the shop sends.
const { eh } = require('../utils/helpers');

const VERB = { Placed: 'has been received', Confirmed: 'is confirmed', 'In production': 'is now in production', Shipped: 'has been shipped', Delivered: 'has been delivered', Cancelled: 'has been cancelled' };

// The common branded frame: header, heading, body and an optional button [text, link].
const shell = (kicker, heading, bodyHtml, btn) => `<!doctype html><html><body style="margin:0;background:#f6f7ff;font-family:Arial,Helvetica,sans-serif;color:#0f172a"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden"><tr><td style="background:#0f172a;padding:22px;text-align:center"><span style="color:#ffffff;font-size:26px;letter-spacing:6px;font-weight:bold">TRIQAS</span><br><span style="color:#e8a93b;font-size:12px;letter-spacing:2px">FASHION WITHOUT BORDERS</span></td></tr><tr><td style="padding:26px"><p style="margin:0 0 6px;color:#5b5ff0;font-weight:bold;letter-spacing:1px;font-size:13px">${eh(kicker)}</p><h2 style="margin:0 0 12px;font-size:22px">${eh(heading)}</h2><div style="font-size:15px;line-height:1.6">${bodyHtml}</div>${btn ? `<p style="text-align:center;margin:24px 0 6px"><a href="${eh(btn[1])}" style="background:#5b5ff0;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block">${eh(btn[0])}</a></p>` : ''}</td></tr><tr><td style="background:#f1f5f9;padding:14px;text-align:center;font-size:12px;color:#64748b">TRIQAS Collections · Fashion Without Borders</td></tr></table></td></tr></table></body></html>`;

const lines = o => (o.items || []).map(i => '- ' + i.name + ' (' + i.size + (i.color ? ', ' + i.color : '') + ') x' + i.qty).join('\n');

// "Your order is <status>" e-mail to the customer. msg = the status message from Admin > Settings, b = site address.
function orderMail(o, msg, b) {
  const st = o.status, name = (o.delivery && o.delivery.name) || '', td = 'padding:8px 0;border-bottom:1px solid #e2e8f0';
  const rows = (o.items || []).map(i => `<tr><td style="${td}">${eh(i.name)}<br><span style="color:#64748b;font-size:13px">${eh(i.size)}${i.color ? ' · ' + eh(i.color) : ''}</span></td><td style="${td};text-align:center">× ${eh(i.qty)}</td><td style="${td};text-align:right">$${eh((Number(i.price) * Number(i.qty)).toFixed(2))}</td></tr>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#f6f7ff;font-family:Arial,Helvetica,sans-serif;color:#0f172a"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden"><tr><td style="background:#0f172a;padding:22px;text-align:center"><span style="color:#ffffff;font-size:26px;letter-spacing:6px;font-weight:bold">TRIQAS</span><br><span style="color:#e8a93b;font-size:12px;letter-spacing:2px">FASHION WITHOUT BORDERS</span></td></tr><tr><td style="padding:26px"><p style="margin:0 0 6px;color:#5b5ff0;font-weight:bold;letter-spacing:1px;font-size:13px">ORDER ${eh(st.toUpperCase())}</p><h2 style="margin:0 0 12px;font-size:22px">Hello ${eh(name)},</h2><p style="margin:0 0 18px;font-size:15px;line-height:1.6;white-space:pre-line">${eh(msg)}</p><p style="margin:0 0 8px;font-size:14px"><b>Order number:</b> ${eh(o.id)}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">${rows}<tr><td colspan="2" style="padding:10px 0;font-weight:bold">Total</td><td style="padding:10px 0;text-align:right;font-weight:bold">$${eh(o.total)}</td></tr></table><p style="text-align:center;margin:24px 0 6px"><a href="${eh(b)}/#/track" style="background:#5b5ff0;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block">Track your order</a></p></td></tr><tr><td style="background:#f1f5f9;padding:14px;text-align:center;font-size:12px;color:#64748b">TRIQAS Collections · Fashion Without Borders</td></tr></table></td></tr></table></body></html>`;
  const text = 'Hello ' + name + ',\n\n' + msg + '\n\nOrder number: ' + o.id + '\n' + lines(o) + '\nTotal: $' + o.total + '\n\nTrack your order: ' + b + '/#/track\n\nTRIQAS - Fashion Without Borders';
  return { subject: 'Your TRIQAS order ' + o.id + ' ' + (VERB[st] || st), text, html };
}

// Short e-mail with one button (confirm e-mail, reset password).
function linkMail(kicker, heading, intro, btnText, link, note) {
  return {
    text: intro + '\n\n' + link + '\n\n' + note + '\n\nTRIQAS - Fashion Without Borders',
    html: shell(kicker, heading, '<p style="margin:0 0 12px">' + eh(intro) + '</p><p style="margin:0;color:#64748b;font-size:13px">' + eh(note) + '</p>', [btnText, link])
  };
}

// The owner's copy of a new order.
const newOrderText = (o, withEmail) => 'New order ' + o.id + '\nName: ' + o.delivery.name + '\nPhone: ' + o.delivery.phone + (withEmail ? '\nEmail: ' + o.delivery.email : '') + '\nAddress: ' + o.delivery.address + ', ' + o.delivery.city + ', ' + o.delivery.country + '\nTotal: $' + o.total + '\n' + lines(o);

const detailRows = sum => '<table role="presentation" cellpadding="4" style="font-size:14px">' + sum.map(x => '<tr><td style="color:#64748b;vertical-align:top">' + eh(x[0]) + '</td><td>' + eh(x[1]) + '</td></tr>').join('') + '</table>';

// Custom kit request: e-mail to the owner and to the customer.
function quoteOwnerMail(r, ref, sum, adminUrl) {
  return { subject: 'New custom kit request from ' + r.name + ' (' + ref + ')', text: 'You have a new custom kit request (' + ref + ').\n\n' + sum.map(x => x[0] + ': ' + x[1]).join('\n') + '\n\nOpen it in the admin page: ' + adminUrl, html: shell('NEW CUSTOM KIT REQUEST', r.name + ' · ' + ref, detailRows(sum), ['Open admin page', adminUrl]) };
}
function quoteCustomerMail(r, ref, sum) {
  const part = sum.slice(2, 7);
  return { subject: 'We received your TRIQAS custom kit request', text: 'Hello ' + r.name + ',\n\nThank you for your custom kit request. We received it (reference ' + ref + ') and will contact you soon.\n\n' + part.map(x => x[0] + ': ' + x[1]).join('\n') + '\n\nTRIQAS - Fashion Without Borders', html: shell('REQUEST RECEIVED', 'Hello ' + r.name + ',', '<p style="margin:0 0 12px">Thank you for your custom kit request. We received it and will contact you soon.</p><p style="margin:0 0 12px"><b>Reference:</b> ' + eh(ref) + '</p>' + detailRows(part)) };
}
const quoteWhatsApp = (r, id) => 'New custom kit request\nName: ' + r.name + '\nContact: ' + r.contact + '\nSport: ' + r.sport + '\nQuantity: ' + r.quantity + '\nColours: ' + r.colors + '\nNames/numbers: ' + r.numbers + '\nDetails: ' + r.details + '\nPhotos: ' + r.images.length + ' (see admin page)\nRef: ' + id.slice(0, 8).toUpperCase();

function reviewMail(r, adminUrl) {
  return { subject: 'New review to approve: ' + r.product, text: 'New ' + r.rating + '-star review of ' + r.product + ' by ' + r.name + ':\n\n' + r.text + '\n\nApprove or delete it in the admin page (reviews tab): ' + adminUrl, html: shell('NEW REVIEW TO APPROVE', r.product + ' · ' + '★'.repeat(r.rating), '<p style="margin:0 0 8px"><b>' + eh(r.name) + '</b></p><p style="margin:0">' + eh(r.text) + '</p>', ['Open admin page', adminUrl]) };
}

function adminResetMail(link) {
  return { subject: 'Reset your TRIQAS admin password', text: 'Someone asked to reset the TRIQAS admin password.\n\nOpen this link within 30 minutes to choose a new password:\n' + link + '\n\nIf this was not you, ignore this email. Nothing changes.', html: '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px"><h2 style="margin:0 0 10px">Reset your admin password</h2><p>Someone asked to reset the TRIQAS admin password. The link works once, for 30 minutes.</p><p style="text-align:center;margin:24px 0"><a href="' + eh(link) + '" style="background:#5b5ff0;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold">Choose a new password</a></p><p style="color:#64748b;font-size:13px">If this was not you, ignore this email. Nothing changes.</p></div>' };
}

module.exports = { orderMail, linkMail, newOrderText, quoteOwnerMail, quoteCustomerMail, quoteWhatsApp, reviewMail, adminResetMail };
