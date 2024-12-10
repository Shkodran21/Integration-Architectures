const mongoose = require('mongoose');

const PerformanceRecordSchema = new mongoose.Schema({
    sID: { type: Number, ref: 'Salesman', required: true }, // Referenz über sID
    year: { type: Number, required: true },
    totalSales: { type: Number, required: true },
    customerSatisfaction: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PerformanceRecord', PerformanceRecordSchema, 'Performance-Record');
