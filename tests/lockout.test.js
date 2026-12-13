// DEF-04: sign-in lockout after 5 wrong passwords. Each test has its own server, so locks never leak between tests.
const { test } = require('node:test');
const assert = require('node:assert');
const { startServer, registerCustomer } = require('./helpers');

test('DEF-04: admin sign-in locks after 5 wrong passwords (6th try is blocked)', async () => {
  const S = await startServer(), wrong = { email: 'admin@test.com', token: 'nope' }, codes = [];
  for (let i = 0; i < 6; i++) codes.push((await S.call('POST', '/api/auth', wrong)).status);
  assert.deepEqual(codes, [401, 401, 401, 401, 401, 429]);
  assert.equal((await S.call('POST', '/api/auth', { email: 'admin@test.com', token: 'AdminPass123' })).status, 429); // right password is refused while locked
  await S.close();
});

test('DEF-04: 4 wrong admin passwords do not lock, and the right one still works', async () => {
  const S = await startServer();
  for (let i = 0; i < 4; i++) await S.call('POST', '/api/auth', { email: 'admin@test.com', token: 'nope' });
  assert.equal((await S.call('POST', '/api/auth', { email: 'admin@test.com', token: 'AdminPass123' })).status, 200);
  await S.close();
});

test('DEF-04: other admin API calls with a wrong password count towards the lock too', async () => {
  const S = await startServer(), bad = { 'x-admin-token': 'nope', 'x-admin-email': 'admin@test.com' }, codes = [];
  for (let i = 0; i < 6; i++) codes.push((await S.call('GET', '/api/orders', undefined, bad)).status);
  assert.deepEqual(codes, [401, 401, 401, 401, 401, 429]);
  await S.close();
});

test('DEF-04: customer login locks after 5 wrong passwords; a correct login resets the counter', async () => {
  const S = await startServer(); await registerCustomer(S.call);
  const bad = { email: 'ali@example.com', password: 'wrong' }, ok = { email: 'ali@example.com', password: 'password1' };
  for (let i = 0; i < 4; i++) assert.equal((await S.call('POST', '/api/login', bad)).status, 401);
  assert.equal((await S.call('POST', '/api/login', ok)).status, 200);                 // success clears the 4 failures
  const codes = []; for (let i = 0; i < 6; i++) codes.push((await S.call('POST', '/api/login', bad)).status);
  assert.deepEqual(codes, [401, 401, 401, 401, 401, 429]);
  assert.equal((await S.call('POST', '/api/login', ok)).status, 429);                 // locked even for the right password
  await S.close();
});

test('DEF-04: a lock on one e-mail does not lock another account', async () => {
  const S = await startServer(); await registerCustomer(S.call); await registerCustomer(S.call, 'sara@example.com');
  for (let i = 0; i < 6; i++) await S.call('POST', '/api/login', { email: 'ali@example.com', password: 'wrong' });
  assert.equal((await S.call('POST', '/api/login', { email: 'sara@example.com', password: 'password1' })).status, 200);
  await S.close();
});
