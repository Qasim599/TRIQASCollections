// ROUTES: admin sign-in and admin tools.
const router = require('express').Router();
const { admin } = require('../middleware/adminAuth');
const ctl = require('../controllers/adminController');

router.get('/api/auth-info', ctl.authInfo);
router.post('/api/auth', ctl.auth);
router.post('/api/admin-reset-request', ctl.resetRequest);
router.post('/api/admin-reset', ctl.reset);
router.get('/api/admin-login', admin, ctl.getLogin);
router.put('/api/admin-login', admin, ctl.putLogin);
router.get('/api/email-settings', admin, ctl.getEmailSettings);
router.put('/api/email-settings', admin, ctl.putEmailSettings);
router.post('/api/test-email', admin, ctl.testEmail);
router.get('/api/uploads/:name', admin, ctl.upload);

module.exports = router;
