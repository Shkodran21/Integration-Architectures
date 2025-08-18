const Order = require('../models/order-model');

/**
 * Liste Orders für sid (+ optional year).
 */
async function listOrders({ sid, year }) {
    const q = { sid: Number(sid) };
    if (year) q.year = Number(year);
    return Order.find(q).sort({ createdAt: -1 }).lean();
}

/**
 * Upsert von Orders (Batch). Bei Neuanlage: orderBonus=0.
 * Erwartet Orders im internen Format (siehe opencrx.service.js -> map).
 */
async function upsertOrdersBatch(sid, orders = []) {
    const sidNum = Number(sid);
    const ops = orders.map((o) => {
        const createdAt = o.createdAt ? new Date(o.createdAt) : new Date();
        const year = new Date(createdAt).getUTCFullYear();

        const doc = {
            sid: sidNum,
            orderNo: o.orderNo ?? null,
            opencrxSalesOrderId: o.opencrxSalesOrderId ?? null,
            clientName: o.clientName ?? '',
            clientRanking: typeof o.clientRanking === 'number' ? o.clientRanking : null,
            createdAt,
            year,
            positions: Array.isArray(o.positions)
                ? o.positions.map((p) => ({
                    productDescription: p.productDescription ?? '',
                    quantity: Number(p.quantity ?? 0),
                    pricePerUnit: Number(p.pricePerUnit ?? 0),
                    amount: Number(
                        p.amount ??
                        Number(p.quantity ?? 0) * Number(p.pricePerUnit ?? 0)
                    ),
                }))
                : [],
        };

        // Upsert: Bonus nur bei Insert auf 0
        const filter = o.orderNo
            ? { sid: sidNum, orderNo: o.orderNo }
            : { sid: sidNum, opencrxSalesOrderId: o.opencrxSalesOrderId || null, createdAt };

        const update = { $setOnInsert: { orderBonus: 0 }, $set: doc };

        return {
            updateOne: {
                filter,
                update,
                upsert: true,
            },
        };
    });

    if (!ops.length) return { upserted: 0, matched: 0, modified: 0 };
    const res = await Order.bulkWrite(ops, { ordered: false });
    return {
        upserted: res.upsertedCount || 0,
        matched: res.matchedCount || 0,
        modified: res.modifiedCount || 0,
    };
}

/**
 * HR setzt Bonus pro Order.
 */
async function setOrderBonus(orderId, bonusValue) {
    const bonus = Number(bonusValue);
    if (isNaN(bonus) || bonus < 0) {
        const err = new Error('bonus must be a non-negative number');
        err.status = 400;
        throw err;
    }
    const updated = await Order.findByIdAndUpdate(
        orderId,
        { $set: { orderBonus: bonus } },
        { new: true, runValidators: true }
    );
    if (!updated) {
        const err = new Error('Order not found');
        err.status = 404;
        throw err;
    }
    return updated.toObject();
}

/**
 * Summe aller Order-Boni für (sid, year).
 */
async function sumOrderBonusByYear(sid, year) {
    const [res] = await Order.aggregate([
        { $match: { sid: Number(sid), year: Number(year) } },
        { $group: { _id: null, total: { $sum: '$orderBonus' } } },
    ]);
    return res?.total ?? 0;
}

module.exports = {
    listOrders,
    upsertOrdersBatch,
    setOrderBonus,
    sumOrderBonusByYear,
};
