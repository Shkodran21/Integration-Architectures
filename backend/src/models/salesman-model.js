const mongoose = require('mongoose');

const SupervisorSchema = new mongoose.Schema({
    name: { type: String, default: null },
    id:   { type: String, default: null },
}, { _id: false });

const SalesmanSchema = new mongoose.Schema({
    // Einheitliche Fach-ID (OpenCRX governmentId / Orange code)
    sid: { type: Number, required: [true, 'sid ist erforderlich'] },

    // Für OrangeHRM-Writeback (technische ID der Orange-API)
    employeeId: { type: String, default: null },

    firstName: { type: String },
    lastName:  { type: String },
    email: {
        type: String,
        validate: {
            validator: v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
            message: 'Ungültige E-Mail'
        }
    },
    fullName: { type: String, default: null },
    dob: { type: String, default: null },
    jobTitle: { type: String, default: null },
    unit: { type: String, default: null },
    supervisor: { type: [SupervisorSchema], default: [] },
    role: { type: String, enum: ['sales', 'ceo', 'hr', 'other'], default: 'other' },
    isSalesman: { type: Boolean, default: false },
}, { timestamps: true });

// Indizes
SalesmanSchema.index({ sid: 1 }, { unique: true });
SalesmanSchema.index({ employeeId: 1 }, { unique: true, sparse: true }); // employeeId eindeutig, falls vorhanden
SalesmanSchema.index({ isSalesman: 1 });
SalesmanSchema.index({ role: 1 });

// Fullname befüllen
SalesmanSchema.pre('save', function(next) {
    if (!this.fullName) {
        const parts = [this.firstName, this.lastName].filter(Boolean);
        this.fullName = parts.length ? parts.join(' ') : null;
    }
    next();
});

module.exports = mongoose.model('Salesman', SalesmanSchema);
