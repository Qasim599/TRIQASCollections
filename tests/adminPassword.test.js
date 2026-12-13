// DEF-06: the admin password is stored as a hash. These tests run WITHOUT the ADMIN_TOKEN variable, so they have their own file (own process).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { startServer } = require('./helpers');

test('DEF-06: admin password file holds a hash, never the password', async () => {
  const T = await startServer({ ADMIN_TOKEN: null, ADMIN_EMAIL: '' });   // no env password: uses admin-login.json
  delete process.env.ADMIN_TOKEN;
  const file = JSON.parse(fs.readFileSync(path.join(T.dir, 'admin-login.json'), 'utf8'));
  assert.ok(file.hash && file.salt); assert.equal(file.password, undefined);
  await T.close();
});
test('DEF-06: an old plain-text admin-login.json is converted to a hash on start, and the password still works', async () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'triqas-mig-'));
  fs.writeFileSync(path.join(dir, 'admin-login.json'), JSON.stringify({ email: 'boss@test.com', password: 'OldPlain123' }));
  const T = await startServer({ ADMIN_TOKEN: null, ADMIN_EMAIL: '', TRIQAS_DATA_DIR: dir });
  delete process.env.ADMIN_TOKEN;
  const raw = fs.readFileSync(path.join(dir, 'admin-login.json'), 'utf8');
  assert.ok(!raw.includes('OldPlain123'));
  assert.equal((await T.call('POST', '/api/auth', { email: 'boss@test.com', token: 'OldPlain123' })).status, 200);
  assert.equal((await T.call('POST', '/api/auth', { email: 'boss@test.com', token: 'wrong' })).status, 401);
  // changing the password from the admin page also stores a hash
  const H = { 'x-admin-token': 'OldPlain123', 'x-admin-email': 'boss@test.com' };
  assert.equal((await T.call('PUT', '/api/admin-login', { password: 'BrandNew456' }, H)).status, 200);
  assert.ok(!fs.readFileSync(path.join(dir, 'admin-login.json'), 'utf8').includes('BrandNew456'));
  assert.equal((await T.call('POST', '/api/auth', { email: 'boss@test.com', token: 'BrandNew456' })).status, 200);
  assert.equal((await T.call('POST', '/api/auth', { email: 'boss@test.com', token: 'OldPlain123' })).status, 401);
  await T.close();
});

