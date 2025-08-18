const mongoose = require('mongoose');

const PositionSchema = new mongoose.Schema(
    {
        productDescription: { type: String, default: '' },
        quantity: { type: Number, default: 0 },
        pricePerUnit: { type: Number, default: 0 },
        amount: { type: Number, default: 0 },
    },
    { _id: false }
);

const OrderSchema = new mongoose.Schema(
    {
        sid: { type: Number, index: true, required: true },

        orderNo: { type: String, default: null },
        opencrxSalesOrderId: { type: String, default: null },

        clientName: { type: String, default: '' },
        clientRanking: { type: Number, default: null },

        createdAt: { type: Date, required: true },
        year: { type: Number, index: true, required: true },

        positions: { type: [PositionSchema], default: [] },

        // HR pflegt den Bonus PRO ORDER (Start = 0)
        orderBonus: { type: Number, default: 0 },
    },
    {
        timestamps: true,
        collection: 'orders',
    }
);

// year aus createdAt ableiten (falls nicht gesetzt)
OrderSchema.pre('validate', function (next) {
    if (this.createdAt && !this.year) {
        const d = new Date(this.createdAt);
        if (!isNaN(d.getTime())) this.year = d.getUTCFullYear();
    }
    next();
});

// Eindeutig pro Salesman + Ordernummer (wenn vorhanden)
OrderSchema.index(
    { sid: 1, orderNo: 1 },
    { unique: true, partialFilterExpression: { orderNo: { $type: 'string' } } }
);

module.exports = mongoose.model('Order', OrderSchema);
