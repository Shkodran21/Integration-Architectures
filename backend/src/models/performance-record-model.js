const mongoose = require('mongoose');

const PerformanceRecordSchema = new mongoose.Schema({
    sid: { type: Number, ref: 'Salesman', required: true },
    year: { type: Number, required: true },
    totalSales: { type: Number, required: true }, // z.B. 50000 EUR Umsatz
    customerSatisfaction: { type: Number, required: true }, // Skala von 0.0 bis 5.0

    // Bonus basierend auf Kundenzufriedenheit:
    // Formel: bonusFromSatisfaction = customerSatisfaction * 1000
    // Beispiel: 4.8 * 1000 = 4800
    bonusFromSatisfaction: { type: Number, required: true },

    // Bonus basierend auf Gesamtumsatz:
    // Formel: bonusFromSales = totalSales * 0.01
    // Beispiel: 50000 * 0.01 = 500
    bonusFromSales: { type: Number, required: true },

    // Gesamtbonus: Summe der Einzelboni
    // Formel: totalBonus = bonusFromSatisfaction + bonusFromSales
    // Beispiel: 4800 + 500 = 5300
    totalBonus: { type: Number, required: true },

    // Manuelle Anmerkungen durch HR oder CEO zur Berechnung
    remarks: { type: String, default: "" },

    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PerformanceRecord', PerformanceRecordSchema, 'Performance-Record');
