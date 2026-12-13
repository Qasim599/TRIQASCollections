// Sends e-mail through Nodemailer (Gmail by default). Settings come from email-settings.json or EMAIL_* variables.
const fs = require('fs');
const { EMAIL_FILE } = require('../config');
const { EMAILRE } = require('../utils/helpers');

let mailer = null, mailErr = '', EU = '', EPW = '', cfgErr = '';
const cfg = (() => {
  try { return JSON.parse(fs.readFileSync(EMAIL_FILE, 'utf8').replace(/^\uFEFF/, '').replace(/[\u201C\u201D]/g, '"')); }
  catch (e) { cfgErr = fs.existsSync(EMAIL_FILE) ? e.message : 'file not found'; return {}; }
})();
const applyCfg = () => {
  EU = String(process.env.EMAIL_USER || cfg.user || '').trim();
  EPW = String(process.env.EMAIL_PASS || cfg.pass || '').replace(/\s/g, '');
  mailer = null;
};
applyCfg();

function logStatus() {
  console.log('Email settings file: ' + EMAIL_FILE);
  if (cfgErr) console.log('PROBLEM reading email-settings.json (' + cfgErr + '). Fix the file, or use Admin > Settings > Email setup.');
  console.log('Emails: ' + (EU && EPW ? 'ON (sending from ' + EU + ')' : 'OFF - ' + (EU ? 'password is missing' : 'email address is missing') + ' (use Admin > Settings > Email setup)'));
}

async function mail(to, subject, text, html) {
  if (!EU || !EPW) { mailErr = 'Email is not set up yet. Go to Admin > Settings > Email setup.'; return false; }
  if (!EMAILRE.test(to || '')) { mailErr = 'The email address "' + (to || '') + '" is not valid. It must look like name@gmail.com.'; return false; }
  try {
    const host = process.env.EMAIL_HOST || cfg.host, port = Number(process.env.EMAIL_PORT || cfg.port || 587), auth = { user: EU, pass: EPW };
    mailer = mailer || require('nodemailer').createTransport(host ? { host, port, secure: port === 465, auth } : { service: process.env.EMAIL_SERVICE || cfg.service || 'gmail', auth });
    await mailer.sendMail({ from: 'TRIQAS <' + EU + '>', to, subject, text, html }); mailErr = ''; return true;
  } catch (e) {
    const m = String(e.message || ''); console.error('Email failed:', m);
    mailErr = /535|Invalid login|Username and Password|EAUTH/i.test(m) ? 'Gmail refused the login. Use a Gmail App Password (16 letters), not your normal password, and check the Gmail address in Admin > Settings > Email setup.' : /ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|EAI_AGAIN/i.test(m) ? 'The mail server could not be reached (' + m + '). Check the internet connection of the server.' : m;
    mailer = null; return false;
  }
}

function saveSettings(user, pass) {
  cfg.user = user; if (pass) cfg.pass = String(pass).replace(/\s/g, '').slice(0, 100);
  fs.writeFileSync(EMAIL_FILE, JSON.stringify({ user: cfg.user, pass: cfg.pass || '', service: cfg.service }, null, 2)); applyCfg();
}

module.exports = { mail, logStatus, saveSettings, isOn: () => !!(EU && EPW), user: () => EU, hasPass: () => !!EPW, lastError: () => mailErr };
