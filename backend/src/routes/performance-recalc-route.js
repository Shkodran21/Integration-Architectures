// routes/performance-route.js
const express = require('express');
const router = express.Router();
const { checkAuthorization } = require('../middlewares/auth-middleware');

const performanceController = require('../controller/performance-recalc-controller');

// nur HR & CEO dürfen recalculaten
const ALLOWED_ROLES = ['HR', 'CEO'];

// POST /api/performance-record/:sid/:year/recalculate-sales
router.post('/:sid/:year/recalculate-sales',
    checkAuthorization(ALLOWED_ROLES),
    performanceController.recalculateSales
);

module.exports = router;
