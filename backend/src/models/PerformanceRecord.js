const mongoose = require('mongoose');

const PerformanceRecordSchema = new mongoose.Schema({
    salesmanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Salesman', required: true },
    year: { type: Number, required: true },
    totalSales: { type: Number, required: true },
    customerSatisfaction: { type: Number, required: true }, // Score von 1-10
    //createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('PerformanceRecord', PerformanceRecordSchema);
