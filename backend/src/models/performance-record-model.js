const mongoose = require('mongoose');

const ApprovalInfoSchema = new mongoose.Schema({
    byUserId: { type: String, default: null },
    byRole:   { type: String, default: null },   // z.B. "CEO" oder "HR"
    at:       { type: Date,   default: null },
    comment:  { type: String, default: "" },
}, { _id: false });

// Optional: wer hat den Social-Bonus eingetragen?
const SocialEntryInfoSchema = new mongoose.Schema({
    byUserId: { type: String, default: null },
    byRole:   { type: String, default: null },   // "HR" | "CEO"
    at:       { type: Date,   default: null },
    comment:  { type: String, default: "" },
}, { _id: false });


const SalesmanConfirmationSchema = new mongoose.Schema({
    status:   { type: String, enum: ['NONE','ACCEPTED','REJECTED'], default: 'NONE', index: true },
    note:     { type: String, default: "" },
    at:       { type: Date,   default: null },
    byUserId: { type: String, default: null }
}, { _id: false });


const HrRevisionSchema = new mongoose.Schema({
    required: { type: Boolean, default: false, index: true },
    note:     { type: String, default: "" },
    at:       { type: Date,   default: null },
    byUserId: { type: String, default: null }
}, { _id: false });

const PerformanceRecordSchema = new mongoose.Schema({
    sid:  { type: Number, ref: 'Salesman', required: true },
    year: { type: Number, required: true },

    totalSales:            { type: Number, required: true },
    customerSatisfaction:  { type: Number, default: null },

    // Social wird NICHT initialisiert → HR/CEO tragen später per UI ein
    bonusFromSatisfaction: { type: Number, default: 0 },
    // Sales-Bonus wird deterministisch aus totalSales berechnet/gesetzt
    bonusFromSales:        { type: Number, required: true },

    /**
     * totalBonus speichert NUR den vom CEO freigegebenen Snapshot (approved total).
     * Für Live-Anzeige vor Freigabe gibt es das virtuelle Feld `pendingTotal`.
     */
    totalBonus:            { type: Number, default: null },

    remarks: { type: String, default: "" },

    // Workflow
    stage: {
        type: String,
        enum: ['DRAFT', 'PENDING_CEO', 'APPROVED', 'REJECTED'],
        default: 'DRAFT'
    },
    approved:    { type: Boolean, default: false }, // abgeleitet aus stage === 'APPROVED'
    ceoApproval: { type: ApprovalInfoSchema, default: undefined },
    socialEntry: { type: SocialEntryInfoSchema, default: undefined },

    // OrangeHRM-Sync-Metadaten (Push erst nach CEO-Approve + Salesman-Akzeptanz)
    orangeHrm: {
        lastPushedAt:     { type: Date, default: null },
        lastPushedAmount: { type: Number, default: null },
        lastPushStatus:   { type: String, enum: ['NONE','SUCCESS','FAILED'], default: 'NONE' },
        lastPushResponse: { type: mongoose.Schema.Types.Mixed, default: null }
    },

    /** NEU (additiv) */
    salesmanConfirmation: { type: SalesmanConfirmationSchema, default: () => ({}) },
    hrRevision:           { type: HrRevisionSchema,           default: () => ({}) },

    createdAt: { type: Date, default: Date.now },
}, {
    toJSON:   { virtuals: true },
    toObject: { virtuals: true },
    timestamps: true
});

// Virtuell: Live-Berechnung (Social null → 0)
PerformanceRecordSchema.virtual('pendingTotal').get(function() {
    const social = this.bonusFromSatisfaction ?? 0;
    const sales  = this.bonusFromSales ?? 0;
    return Number(social) + Number(sales);
});

// Validierungs-Guard vor Approve (BEIBEHALTEN)
PerformanceRecordSchema.pre('validate', function(next) {
    if (this.stage === 'APPROVED' && (this.customerSatisfaction == null)) {
        return next(new Error('Cannot approve: customerSatisfaction is null.'));
    }
    next();
});

// abgeleitetes Flag & Approved-Snapshot setzen (BEIBEHALTEN)
PerformanceRecordSchema.pre('save', function(next) {
    this.approved = this.stage === 'APPROVED';
    if (this.stage === 'APPROVED' && (this.totalBonus == null)) {
        this.totalBonus = this.pendingTotal; // freeze approved total
    }
    next();
});

PerformanceRecordSchema.index({ sid: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('PerformanceRecord', PerformanceRecordSchema, 'Performance-Record');
