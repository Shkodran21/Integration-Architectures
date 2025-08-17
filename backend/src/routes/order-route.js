// routes/order-route.js
const express = require('express');
const router = express.Router();
const { checkAuthorization } = require('../middlewares/auth-middleware');

const ordersController = require('../controller/order-controller');

// GET /api/orders/:sid?year=YYYY
router.get('/:sid', checkAuthorization(['HR', 'CEO']), ordersController.list);

// POST /api/orders/:sid/import
router.post('/:sid/import', checkAuthorization(['HR', 'CEO']), ordersController.importManual);

// POST /api/orders/:sid/import/opencrx
router.post('/:sid/import/opencrx', checkAuthorization(['HR', 'CEO']), ordersController.importOpencrx);

// PATCH /api/orders/:orderId/bonus
router.patch('/:orderId/bonus', checkAuthorization(['HR', 'CEO']), ordersController.setBonus);

module.exports = router;
