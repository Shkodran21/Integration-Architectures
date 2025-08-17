// controller/orders-controller.js
const OrderService = require('../services/order-service');
const OpenCrxService = require('../services/open-crx-service');

/**
 * GET handler: /api/orders/:sid?year=YYYY
 */
async function list(req, res, next) {
    try {
        const { sid } = req.params;
        const { year } = req.query;
        const data = await OrderService.listOrders({ sid, year });
        res.json(data);
    } catch (e) { next(e); }
}

/**
 * POST handler: /api/orders/:sid/import
 * Body: { orders: [ { orderNo?, opencrxSalesOrderId?, clientName?, clientRanking?, createdAt, positions: [...] } ] }
 */
async function importManual(req, res, next) {
    try {
        const { sid } = req.params;
        const { orders } = req.body || {};
        const result = await OrderService.upsertOrdersBatch(sid, Array.isArray(orders) ? orders : []);
        res.status(201).json({ message: 'Orders upserted', result });
    } catch (e) { next(e); }
}

/**
 * POST handler: /api/orders/:sid/import/opencrx
 * Body (optional): { year?: number }
 */
async function importOpencrx(req, res, next) {
    try {
        const { sid } = req.params;
        const { year } = req.body || {};
        const out = await OpenCrxService.syncOrdersToCollectionBySid({ sid, year });
        res.status(201).json({ message: 'Orders from OpenCRX imported and upserted', ...out });
    } catch (e) { next(e); }
}

/**
 * PATCH handler: /api/orders/:orderId/bonus
 * Body: { bonus: number }
 */
async function setBonus(req, res, next) {
    try {
        const { orderId } = req.params;
        const { bonus } = req.body || {};
        const updated = await OrderService.setOrderBonus(orderId, bonus);
        res.json(updated);
    } catch (e) { next(e); }
}

module.exports = {
    list,
    importManual,
    importOpencrx,
    setBonus,
};
