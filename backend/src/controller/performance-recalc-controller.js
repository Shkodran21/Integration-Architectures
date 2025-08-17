// controller/performance-controller.js
const mongoose = require('mongoose');
const OrderService = require('../services/order-service');

let PerformanceRecord;
try {
    PerformanceRecord = require('../models/performance-record-model'); // dein bestehendes Model
} catch (e) {
    PerformanceRecord = mongoose.model('PerformanceRecord');
}

/**
 * POST /api/performance-record/:sid/:year/recalculate-sales
 * - Summiert Order-Boni (Collection "orders") für das Jahr
 * - Schreibt Ergebnis in `bonusFromSales`
 * - Approved-Records bleiben UNVERÄNDERT (409 Conflict)
 * - Keine Ableitung aus totalSales, totalBonus bleibt unberührt
 */
async function recalculateSales(req, res, next) {
    try {
        const { sid, year } = req.params;

        // 1) Summe der Order-Boni für (sid, year)
        const sumOrderBonuses = await OrderService.sumOrderBonusByYear(sid, year);

        // 2) Record laden
        const filter = { sid: Number(sid), year: Number(year) };
        let perf = await PerformanceRecord.findOne(filter);

        // 3) Wenn Record existiert und approved => NICHT ändern
        if (perf) {
            const isApproved =
                perf.approved === true ||
                (typeof perf.stage === 'string' && perf.stage.toUpperCase() === 'APPROVED');

            if (isApproved) {
                return res.status(409).json({
                    message: 'Approved records are read-only. Create a new record or revert first.',
                    record: perf,
                });
            }

            // 4) Nicht genehmigt: nur bonusFromSales aktualisieren
            perf.bonusFromSales = sumOrderBonuses;
            await perf.save();

            return res.json({
                message: 'PerformanceRecord updated (bonusFromSales from orders)',
                bonusFromSales: sumOrderBonuses,
                bonusFromSatisfaction: perf.bonusFromSatisfaction ?? 0,
                record: perf,
            });
        }

        // 5) Kein Record vorhanden: neu anlegen (nicht approved)
        perf = await PerformanceRecord.create({
            sid: Number(sid),
            year: Number(year),
            bonusFromSales: sumOrderBonuses, // << hier wird geschrieben
            // bonusFromSatisfaction bleibt 0/undefiniert; Social-Flow setzt es separat
            // totalBonus bleibt unangetastet (null), wird im Prozess später gesetzt
            stage: 'DRAFT',        // optional, falls im Schema
            approved: false,       // optional, falls im Schema
        });

        return res.status(201).json({
            message: 'PerformanceRecord created (bonusFromSales from orders)',
            bonusFromSales: sumOrderBonuses,
            bonusFromSatisfaction: perf.bonusFromSatisfaction ?? 0,
            record: perf,
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    recalculateSales,
};
