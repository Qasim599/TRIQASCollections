// ROUTES: puts all route files together. Order matters: orderRoutes ends with a catch-all PATCH, so it comes last.
const router = require('express').Router();

router.use(require('./catalogRoutes'));
router.use(require('./customerRoutes'));
router.use(require('./adminRoutes'));
router.use(require('./orderRoutes'));

module.exports = router;
