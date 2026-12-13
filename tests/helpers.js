// Test helper: starts the real app on a random port with a throw-away data folder.
const fs = require('fs'), os = require('os'), path = require('path');

async function startServer(env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'triqas-test-'));
  Object.assign(process.env, { TRIQAS_DATA_DIR: dir, ADMIN_TOKEN: 'AdminPass123', ADMIN_EMAIL: 'admin@test.com' }, env);
  if (env.ADMIN_TOKEN === null) delete process.env.ADMIN_TOKEN;
  for (const k of Object.keys(require.cache)) if (!k.includes('node_modules')) delete require.cache[k]; // fresh app for every test file
  const server = require('../app')().listen(0); server.unref(); // a failing test must not keep the process alive
  await new Promise(r => server.once('listening', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (method, url, body, headers = {}) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
    return { status: r.status, body: j };
  };
  return { base, dir, call, close: () => new Promise(r => server.close(r)) };
}

const ADMIN = { 'x-admin-token': 'AdminPass123', 'x-admin-email': 'admin@test.com' };
const delivery = { name: 'Ali Khan', phone: '0300111222', email: 'ali@example.com', address: '12 Main St', city: 'Lahore', country: 'Pakistan' };
const product = { name: 'Test Tee', category: 'Activewear', sub: 'T', price: '19.5', discount: '0', sizes: 'S,M', color: 'Red', moq: '1', images: [] };

async function registerCustomer(call, email = 'ali@example.com') {
  const r = await call('POST', '/api/register', { name: 'Ali Khan', email, password: 'password1' });
  return { Authorization: 'Bearer ' + r.body.token };
}

module.exports = { startServer, ADMIN, delivery, product, registerCustomer };
