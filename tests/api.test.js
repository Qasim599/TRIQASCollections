// General regression tests for the features that existed before the MVC refactor.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startServer, ADMIN, delivery, product, registerCustomer } = require('./helpers');

let S, cust;
const item = (o = {}) => ({ name: 'Football Jersey', size: 'M', color: 'Red', qty: 1, ...o });
before(async () => { S = await startServer(); cust = await registerCustomer(S.call); });
after(() => S.close());

test('catalogue lists the 26 seeded products', async () => {
  const r = await S.call('GET', '/api/products'); assert.equal(r.status, 200); assert.equal(r.body.length, 26);
});
test('storefront and admin pages are served', async () => {
  assert.equal((await S.call('GET', '/')).status, 200); assert.equal((await S.call('GET', '/admin.html')).status, 200);
});
test('register validates name, email and password length', async () => {
  assert.equal((await S.call('POST', '/api/register', { email: 'a@b.com', password: 'password1' })).status, 400);
  assert.equal((await S.call('POST', '/api/register', { name: 'A', email: 'bad', password: 'password1' })).status, 400);
  assert.equal((await S.call('POST', '/api/register', { name: 'A', email: 'a@b.com', password: 'short' })).status, 400);
});
test('duplicate registration is refused', async () => {
  assert.equal((await S.call('POST', '/api/register', { name: 'Ali', email: 'ali@example.com', password: 'password1' })).status, 409);
});
test('profile can be read and updated; stored password is a hash', async () => {
  assert.equal((await S.call('GET', '/api/me', undefined, cust)).body.email, 'ali@example.com');
  assert.equal((await S.call('PUT', '/api/me', { name: 'Ali K', city: 'Lahore' }, cust)).body.name, 'Ali K');
  const d = JSON.parse(require('fs').readFileSync(require('path').join(S.dir, 'data.json')));
  assert.ok(d.users[0].hash && !JSON.stringify(d.users[0]).includes('password1'));
});
test('ordering needs a login', async () => {
  assert.equal((await S.call('POST', '/api/orders', { items: [item()], delivery })).status, 401);
});
test('order validation: empty cart, bad size, no colour, quantity 0 / negative / text', async () => {
  const bad = async (items, msg) => { const r = await S.call('POST', '/api/orders', { items, delivery }, cust); assert.equal(r.status, 400, msg); };
  await bad([], 'empty'); await bad([item({ size: 'ZZ' })], 'size'); await bad([item({ color: '' })], 'colour');
  await bad([item({ qty: 0 })], 'qty 0'); await bad([item({ qty: -3 })], 'qty -3'); await bad([item({ qty: 'abc' })], 'qty text');
});
test('a valid order is saved with the server-side price and shows under My orders', async () => {
  const r = await S.call('POST', '/api/orders', { items: [item({ qty: 3, price: 1 })], delivery }, cust);
  assert.equal(r.status, 201); assert.equal(r.body.total, 90); // client-sent price is ignored
  assert.equal((await S.call('GET', '/api/my-orders', undefined, cust)).body[0].id, r.body.id);
  assert.equal((await S.call('GET', '/api/my-orders')).status, 401);
});
test('minimum order quantity and bulk price tiers', async () => {
  await S.call('POST', '/api/products', { ...product, name: 'Bulk Tee', moq: '2', tiers: '10:15, 50:12', price: '20' }, ADMIN);
  const o = n => S.call('POST', '/api/orders', { items: [item({ name: 'Bulk Tee', size: 'S', qty: n })], delivery }, cust);
  assert.equal((await o(1)).status, 400);
  assert.equal((await o(2)).body.total, 40);
  assert.equal((await o(10)).body.total, 150);
});
test('product discount is applied to the order price', async () => {
  await S.call('POST', '/api/products', { ...product, name: 'Sale Tee', price: '100', discount: '25' }, ADMIN);
  assert.equal((await S.call('POST', '/api/orders', { items: [item({ name: 'Sale Tee', size: 'S' })], delivery }, cust)).body.total, 75);
});
test('tracking works with any letter case and rejects unknown numbers', async () => {
  const id = (await S.call('POST', '/api/orders', { items: [item()], delivery }, cust)).body.id;
  assert.equal((await S.call('GET', '/api/track/' + id.toLowerCase())).body.status, 'Placed');
  assert.equal((await S.call('GET', '/api/track/TQ-000000')).status, 404);
});
test('admin routes reject customers and anonymous callers', async () => {
  assert.equal((await S.call('GET', '/api/orders')).status, 401);
  assert.equal((await S.call('GET', '/api/orders', undefined, cust)).status, 401);
  assert.equal((await S.call('GET', '/api/orders', undefined, ADMIN)).status, 200);
});
test('order status: invalid value rejected, valid value saved, unknown order 404', async () => {
  const id = (await S.call('POST', '/api/orders', { items: [item()], delivery }, cust)).body.id;
  assert.equal((await S.call('PATCH', '/api/orders/' + id, { status: 'Banana' }, ADMIN)).status, 400);
  assert.equal((await S.call('PATCH', '/api/orders/' + id, { status: 'Shipped' }, ADMIN)).body.status, 'Shipped');
  assert.equal((await S.call('PATCH', '/api/orders/TQ-NOPE', { status: 'Shipped' }, ADMIN)).status, 404);
  assert.equal((await S.call('PATCH', '/api/users/x', { status: 'x' }, ADMIN)).status, 404);
});
test('custom kit requests are stored and listed for the admin only', async () => {
  const q = await S.call('POST', '/api/quotes', { name: 'Haider', contact: '0336', sport: 'Running', quantity: '5' });
  assert.equal(q.status, 201);
  assert.equal((await S.call('GET', '/api/quotes')).status, 401);
  assert.equal((await S.call('PATCH', '/api/quotes/' + q.body.id, { status: 'contacted' }, ADMIN)).body.status, 'contacted');
});
test('reviews appear only after the admin approves them', async () => {
  const rv = { product: 'Football Jersey', name: 'A', rating: 5, text: 'very good' };
  assert.equal((await S.call('POST', '/api/reviews', { ...rv, rating: 9 })).status, 400);
  assert.equal((await S.call('POST', '/api/reviews', rv)).status, 201);
  assert.equal((await S.call('GET', '/api/reviews')).body.length, 0);
  const id = (await S.call('GET', '/api/reviews-all', undefined, ADMIN)).body[0].id;
  await S.call('PATCH', '/api/reviews/' + id, { approved: true }, ADMIN);
  assert.equal((await S.call('GET', '/api/reviews')).body.length, 1);
});
test('settings: admin can change texts and status messages', async () => {
  await S.call('PUT', '/api/settings', { delivery: 'Custom', msgs: { Shipped: 'On the way' } }, ADMIN);
  const r = (await S.call('GET', '/api/settings')).body; assert.equal(r.delivery, 'Custom'); assert.equal(r.msgs.Shipped, 'On the way');
});
test('logout ends the session', async () => {
  const t = (await S.call('POST', '/api/login', { email: 'ali@example.com', password: 'password1' })).body.token, h = { Authorization: 'Bearer ' + t };
  assert.equal((await S.call('GET', '/api/me', undefined, h)).status, 200);
  await S.call('POST', '/api/logout', {}, h);
  assert.equal((await S.call('GET', '/api/me', undefined, h)).status, 401);
});
test('admin photos upload is private and rejects odd file names', async () => {
  assert.equal((await S.call('GET', '/api/uploads/x.jpg')).status, 401);
  assert.equal((await S.call('GET', '/api/uploads/..%2Fdata.json', undefined, ADMIN)).status, 404);
});
