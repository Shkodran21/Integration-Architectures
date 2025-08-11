// backend/src/models/performance-record-model.js
const mongoose = require('mongoose');

const ApprovalInfoSchema = new mongoose.Schema({
    byUserId: { type: String, default: null },
    byRole:   { type: String, default: null },   // z.B. "CEO" (später nutzbar)
    at:       { type: Date,   default: null },
    comment:  { type: String, default: "" },
}, { _id: false });

const PerformanceRecordSchema = new mongoose.Schema({
    sid: { type: Number, ref: 'Salesman', required: true },
    year: { type: Number, required: true },

    totalSales: { type: Number, required: true },
    customerSatisfaction: { type: Number, required: true },

    bonusFromSatisfaction: { type: Number, required: true },
    bonusFromSales: { type: Number, required: true },
    totalBonus: { type: Number, required: true },

    remarks: { type: String, default: "" },

    // === NEU: Freigabe-Workflow ===
    stage: {                                     // kleine Statusmaschine
        type: String,
        enum: ['PENDING_CEO', 'APPROVED', 'REJECTED'],
        default: 'PENDING_CEO'
    },
    approved: { type: Boolean, default: false }, // abgeleitet aus stage === 'APPROVED'
    ceoApproval: { type: ApprovalInfoSchema, default: undefined },

    // === NEU: OrangeHRM-Sync-Metadaten (optional, hilfreich) ===
    orangeHrm: {
        lastPushedAt: { type: Date, default: null },
        lastPushedAmount: { type: Number, default: null },
        lastPushStatus: { type: String, enum: ['NONE','SUCCESS','FAILED'], default: 'NONE' },
        lastPushResponse: { type: mongoose.Schema.Types.Mixed, default: null }
    },

    createdAt: { type: Date, default: Date.now },
});

// abgeleitetes Flag aktuell halten
PerformanceRecordSchema.pre('save', function(next) {
    this.approved = this.stage === 'APPROVED';
    next();
});

// (optional sinnvoll) eindeutige Kombination
PerformanceRecordSchema.index({ sid: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('PerformanceRecord', PerformanceRecordSchema, 'Performance-Record');
