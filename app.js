// Builds the Express application: middleware, static files (the View), then the routes.
const express = require('express'), compression = require('compression');
const { PUBLIC_DIR, PRODUCT_IMG_DIR } = require('./config');
const adminModel = require('./models/adminModel');
const mailService = require('./services/mailService');
const securityHeaders = require('./middleware/security');
const { admin } = require('./middleware/adminAuth');

function createApp() {
  adminModel.init();
  mailService.logStatus();
  const app = express();
  app.disable('x-powered-by');
  app.use(compression()); // smaller downloads, faster pages
  app.use(securityHeaders);
  app.use('/api/quotes', express.json({ limit: '8mb' })); // custom-kit requests carry photos
  app.use(['/api/products', '/api/work'], (q, s, n) => q.method === 'GET' ? n() : admin(q, s, n), express.json({ limit: '30mb' })); // product photos (admin only)
  app.use(express.json({ limit: '100kb' }));
  app.use(express.static(PUBLIC_DIR));                                   // VIEW: index.html, admin.html, images
  app.use('/pimg', express.static(PRODUCT_IMG_DIR, { maxAge: '7d' }));  // product photos are public
  app.use(require('./routes'));
  return app;
}

module.exports = createApp;
