// ROUTES: customer accounts.
const router = require('express').Router();
const auth = require('../controllers/authController');

router.post('/api/register', auth.register);
router.post('/api/verify-email', auth.verifyEmail);
router.post('/api/resend-verification', auth.resendVerification);
router.post('/api/login', auth.login);
router.post('/api/forgot-password', auth.forgotPassword);
router.post('/api/reset-password', auth.resetPassword);
router.post('/api/logout', auth.logout);
router.get('/api/me', auth.me);
router.put('/api/me', auth.updateMe);
router.put('/api/me/password', auth.changePassword);

module.exports = router;
