// ROUTES: orders, custom kit requests, reviews.
const router = require('express').Router();
const { admin } = require('../middleware/adminAuth');
const orders = require('../controllers/orderController');
const quotes = require('../controllers/quoteController');
const reviews = require('../controllers/reviewController');

router.get('/api/track/:id', orders.track);
router.post('/api/orders', orders.create);
router.get('/api/my-orders', orders.myOrders);
router.post('/api/quotes', quotes.create);

router.get('/api/reviews', reviews.listPublic);
router.post('/api/reviews', reviews.create);
router.get('/api/reviews-all', admin, reviews.listAll);
router.patch('/api/reviews/:id', admin, reviews.approve);
router.delete('/api/reviews/:id', admin, reviews.remove);

// admin: orders and requests
router.get('/api/orders', admin, orders.listAll);
router.get('/api/orders/summary', admin, orders.summary);
router.get('/api/quotes', admin, quotes.list);
router.post('/api/orders/:id/resend', admin, orders.resend);
router.patch('/api/:col/:id', admin, orders.updateStatus); // status of an order or a custom kit request (kept last: it matches any /api/x/y)

module.exports = router;
