// ROUTES: products, "Our work" gallery, website texts.
const router = require('express').Router();
const { admin } = require('../middleware/adminAuth');
const products = require('../controllers/productController');
const settings = require('../controllers/settingsController');

router.get('/api/products', products.list);
router.post('/api/products', admin, products.create);
router.put('/api/products/:id', admin, products.update);
router.delete('/api/products/:id', admin, products.remove);

router.get('/api/settings', settings.getSettings);
router.put('/api/settings', admin, settings.putSettings);

router.get('/api/work', settings.listWork);
router.post('/api/work', admin, settings.addWork);
router.delete('/api/work/:id', admin, settings.removeWork);

module.exports = router;
