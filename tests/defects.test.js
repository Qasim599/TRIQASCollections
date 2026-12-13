// Regression tests: one group per defect in the Defect Report (5.8).
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { startServer, ADMIN, delivery, product, registerCustomer } = require('./helpers');

let S, cust;
before(async () => { S = await startServer(); cust = await registerCustomer(S.call); });
after(() => S.close());

test('DEF-01: custom kit page no longer calls the undefined loadMP()', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.ok(!html.includes('loadMP'));
});
test('DEF-01: a custom kit request is saved and answered with ok', async () => {
  const r = await S.call('POST', '/api/quotes', { name: 'Haider', contact: '0336', sport: 'Running', quantity: '5', images: [] });
  assert.equal(r.status, 201); assert.equal(r.body.ok, true);
});

for (const bad of ['abc', '-50', '', '0', '   ', null]) {
  test(`DEF-02: price ${JSON.stringify(bad)} is rejected`, async () => {
    const r = await S.call('POST', '/api/products', { ...product, price: bad }, ADMIN);
    assert.equal(r.status, 400); assert.equal(r.body.error, 'Please enter a valid product price.');
  });
}
test('DEF-02: a valid price is saved exactly', async () => {
  const r = await S.call('POST', '/api/products', product, ADMIN);
  assert.equal(r.status, 201); assert.equal(r.body.price, 19.5);
});
test('DEF-02: editing a product with an invalid price is rejected and keeps the old price', async () => {
  const id = (await S.call('GET', '/api/products')).body.find(p => p.name === 'Test Tee').id;
  const r = await S.call('PUT', '/api/products/' + id, { ...product, price: 'free' }, ADMIN);
  assert.equal(r.status, 400);
  assert.equal((await S.call('GET', '/api/products')).body.find(p => p.id === id).price, 19.5);
});

test('DEF-03: admin order summary counts pending / in progress / completed / cancelled', async () => {
  const mk = () => S.call('POST', '/api/orders', { items: [{ name: 'Football Jersey', size: 'M', color: 'Red', qty: 1 }], delivery }, cust);
  const a = (await mk()).body.id, b = (await mk()).body.id, c = (await mk()).body.id, d = (await mk()).body.id;
  await S.call('PATCH', '/api/orders/' + b, { status: 'Shipped' }, ADMIN);
  await S.call('PATCH', '/api/orders/' + c, { status: 'Delivered' }, ADMIN);
  await S.call('PATCH', '/api/orders/' + d, { status: 'Cancelled' }, ADMIN);
  const m = (await S.call('GET', '/api/orders/summary', undefined, ADMIN)).body;
  assert.deepEqual([m.total, m.pending, m.inProgress, m.completed, m.cancelled], [4, 1, 1, 1, 1]);
  assert.equal(m.revenue, 90);            // cancelled order is not counted as sales
  assert.ok(a);
});
test('DEF-03: the summary is admin only', async () => {
  assert.equal((await S.call('GET', '/api/orders/summary')).status, 401);
});

for (const [field, msg] of [['phone', 'Please enter your contact number.'], ['address', 'Please enter your delivery address.'], ['name', 'Please enter your name.'], ['city', 'Please enter your city.'], ['country', 'Please enter your country.']]) {
  test(`DEF-07: server rejects an order with an empty ${field}`, async () => {
    const r = await S.call('POST', '/api/orders', { items: [{ name: 'Football Jersey', size: 'M', color: 'Red', qty: 1 }], delivery: { ...delivery, [field]: '   ' } }, cust);
    assert.equal(r.status, 400); assert.equal(r.body.error, msg);
  });
}
test('DEF-07: server rejects an invalid email and a missing delivery object', async () => {
  const it = [{ name: 'Football Jersey', size: 'M', color: 'Red', qty: 1 }];
  assert.equal((await S.call('POST', '/api/orders', { items: it, delivery: { ...delivery, email: 'nope' } }, cust)).status, 400);
  assert.equal((await S.call('POST', '/api/orders', { items: it }, cust)).status, 400);
});

test('DEF-08: every status change is kept in the order history and shown on Track', async () => {
  const id = (await S.call('POST', '/api/orders', { items: [{ name: 'Football Jersey', size: 'M', color: 'Red', qty: 1 }], delivery }, cust)).body.id;
  await S.call('PATCH', '/api/orders/' + id, { status: 'Confirmed' }, ADMIN);
  await S.call('PATCH', '/api/orders/' + id, { status: 'Confirmed' }, ADMIN);   // same status again: no new entry
  await S.call('PATCH', '/api/orders/' + id, { status: 'Shipped' }, ADMIN);
  const t = (await S.call('GET', '/api/track/' + id)).body;
  assert.deepEqual(t.history.map(h => h.status), ['Placed', 'Confirmed', 'Shipped']);
  assert.ok(t.history.every(h => !isNaN(Date.parse(h.at))));
});
test('DEF-08: an old order without history still shows its current status', async () => {
  const dataFile = path.join(S.dir, 'data.json'), d = JSON.parse(fs.readFileSync(dataFile));
  d.orders.push({ id: 'TQ-OLD111', at: '2026-01-01T00:00:00.000Z', status: 'Confirmed', userId: 'x', items: [], total: 0, delivery: {} });
  fs.writeFileSync(dataFile, JSON.stringify(d));
  const id = 'TQ-OLD111';
  assert.deepEqual((await S.call('GET', '/api/track/' + id)).body.history.map(h => h.status), ['Confirmed']);
  await S.call('PATCH', '/api/orders/' + id, { status: 'Shipped' }, ADMIN);
  assert.deepEqual((await S.call('GET', '/api/track/' + id)).body.history.map(h => h.status), ['Confirmed', 'Shipped']);
});

test('DEF-05: the project follows MVC folders and server.js is only an entry point', () => {
  const root = path.join(__dirname, '..');
  for (const d of ['models', 'views', 'controllers', 'routes', 'middleware', 'services', 'public']) assert.ok(fs.statSync(path.join(root, d)).isDirectory(), d);
  assert.ok(fs.readFileSync(path.join(root, 'server.js'), 'utf8').split('\n').length < 15);
  for (const f of fs.readdirSync(path.join(root, 'controllers'))) assert.ok(!/fs\.(read|write)FileSync\(.*data\.json/.test(fs.readFileSync(path.join(root, 'controllers', f), 'utf8')), 'controllers must not touch data.json directly');
});
