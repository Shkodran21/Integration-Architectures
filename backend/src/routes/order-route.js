// routes/order-route.js
const express = require('express');
const router = express.Router();
const { checkAuthorization } = require('../middlewares/auth-middleware');
const { Types: { ObjectId } } = require('mongoose');
const Order = require('../models/order-model');

const ordersController = require('../controller/order-controller');

// ⬇️ NEU: Detailroute ohne Konflikt mit :sid
// GET /api/orders/id/:orderId
router.get('/id/:orderId',
    checkAuthorization(['HR','CEO']),
    async (req, res, next) => {
        try {
            const { orderId } = req.params;
            if (!ObjectId.isValid(orderId)) return res.status(400).json({ error: 'invalid orderId' });

            const doc = await Order.findById(orderId).lean();
            if (!doc) return res.sendStatus(404);

            res.json(doc);
        } catch (e) { next(e); }
    }
);

// GET /api/orders/:sid?year=YYYY
router.get('/:sid', checkAuthorization(['HR', 'CEO']), ordersController.list);

// POST /api/orders/:sid/import
router.post('/:sid/import', checkAuthorization(['HR', 'CEO']), ordersController.importManual);

// POST /api/orders/:sid/import/opencrx
router.post('/:sid/import/opencrx', checkAuthorization(['HR', 'CEO']), ordersController.importOpencrx);

// PATCH /api/orders/:orderId/bonus
router.patch('/:orderId/bonus', checkAuthorization(['HR', 'CEO']), ordersController.setBonus);

module.exports = router;
