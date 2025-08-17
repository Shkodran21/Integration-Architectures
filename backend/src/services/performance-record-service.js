// services/performance-service.js
const PerformanceRecord = require('../models/performance-record-model');
const Salesman = require('../models/salesman-model');
const OrangeHrmService = require('../services/orange-hrm-service');
// const OpenCRXService = require('../services/open-crx-service'); // nicht mehr für Sales-Bonus benötigt
const OrderService = require('../services/order-service'); // Summe der orderBonus pro Jahr

const SAT_FACTOR = 50; // € pro Punkt (wie ursprünglich)

const toMoney = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function computeSocialBonus(satisfaction = 0) {
    return toMoney((satisfaction || 0) * SAT_FACTOR);
}

// --- Aggregation: Performance + Salesman-Infos für UI/Join
function aggregatePerformances(match = {}) {
    return PerformanceRecord.aggregate([
        { $match: match },
        {
            $lookup: {
                from: 'salesmen',
                let: { perfSid: '$sid' },
                pipeline: [
                    { $match: { $expr: { $eq: ['$sid', '$$perfSid'] } } },
                    {
                        $project: {
                            _id: 0,
                            sid: 1,
                            employeeId: 1,
                            fullName: 1,
                            role: 1,
                            email: 1,
                            isSalesman: 1,
                        },
                    },
                ],
                as: 'employee',
            },
        },
        { $unwind: { path: '$employee', preserveNullAndEmptyArrays: true } },
        {
            $addFields: {
                pendingTotal: {
                    $add: [
                        { $ifNull: ['$bonusFromSales', 0] },
                        { $ifNull: ['$bonusFromSatisfaction', 0] },
                    ],
                },
            },
        },
        {
            $project: {
                _id: 1,
                sid: 1,
                year: 1,
                totalSales: 1,
                customerSatisfaction: 1,
                bonusFromSatisfaction: 1,
                bonusFromSales: 1,
                totalBonus: 1,
                remarks: 1,
                stage: 1,
                pendingTotal: 1,
                approved: 1,
                ceoApproval: 1,
                orangeHrm: 1,
                createdAt: 1,
                updatedAt: 1,

                // Zusatz aus Salesman
                employeeSid: '$employee.sid',
                employeeId: '$employee.employeeId',
                employeeFullName: '$employee.fullName',
                employeeRole: '$employee.role',
                employeeEmail: '$employee.email',
                employeeIsSalesman: '$employee.isSalesman',
            },
        },
    ]);
}

const PerformanceService = {
    // Filter optional: ?stage=PENDING_CEO
    async getAllPerformances(filter = {}) {
        const match = {};
        if (filter.stage) match.stage = String(filter.stage);
        return aggregatePerformances(match);
    },

    async getPerformancesBySalesmansid(sid) {
        const numSid = Number(sid);
        if (Number.isNaN(numSid)) throw new Error('sid must be a number');
        return aggregatePerformances({ sid: numSid });
    },

    async createPerformance(data) {
        try {
            const salesman = await Salesman.findOne({ sid: data.sid });
            if (!salesman) throw new Error('Invalid sid. Salesman does not exist.');

            const sid = Number(data.sid);
            const year = Number(data.year);
            const ts = Number(data.totalSales ?? 0);

            // ACHTUNG: bonusFromSales NICHT mehr aus totalSales ableiten!
            const newPerformance = new PerformanceRecord({
                sid,
                year,
                totalSales: ts,
                customerSatisfaction: null,
                bonusFromSales: 0,                 // Startwert; wird via Recalc aus Orders gesetzt
                bonusFromSatisfaction: 0,
                totalBonus: null,
                remarks: typeof data.remarks === 'string' ? data.remarks : '',
                stage: 'DRAFT',
            });

            return await newPerformance.save();
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async updatePerformance(sid, year, data) {
        try {
            const numSid  = Number(sid);
            const numYear = Number(year);

            let record = await PerformanceRecord.findOne({ sid: numSid, year: numYear });

            // Nur Sales & Remarks dürfen hier geändert werden (Satisfaction NICHT!)
            const ts = Number(data?.totalSales ?? record?.totalSales ?? 0);
            const hasRemarks = Object.prototype.hasOwnProperty.call(data || {}, 'remarks');
            const remarksVal = hasRemarks ? data.remarks : undefined;

            // === NEU: Approved-Records NIE anpassen, einfach unverändert zurückgeben ===
            if (record && (record.approved === true ||
                (typeof record.stage === 'string' && record.stage.toUpperCase() === 'APPROVED'))) {
                // Optional: Logging hier, wenn du möchtest
                return record; // unverändert
            }

            if (!record) {
                // NEU: bonusFromSales NICHT aus totalSales ableiten
                record = new PerformanceRecord({
                    sid: numSid,
                    year: numYear,
                    customerSatisfaction: null,
                    totalSales: ts,
                    bonusFromSales: 0,               // bleibt 0 bis Recalc aus Orders läuft
                    bonusFromSatisfaction: 0,
                    totalBonus: null,                // Snapshot erst bei CEO-Approve
                    remarks: typeof remarksVal === 'string' ? remarksVal : '',
                    stage: 'DRAFT',
                    approved: false,
                });
                await record.save();
                return record;
            }

            // Nicht genehmigt: nur totalSales und optional remarks anpassen
            record.totalSales = ts;
            if (typeof remarksVal === 'string') {
                record.remarks = remarksVal;
            }

            await record.save();
            return record;

        } catch (err) {
            console.error('Fehler beim Update/Insert eines Performance-Datensatzes:', err.message);
            throw new Error(err.message);
        }
    },

    async recomputeSalesBonus(sid, year) {
        const numSid = Number(sid);
        const numYear = Number(year);

        let rec = await PerformanceRecord.findOne({ sid: numSid, year: numYear });

        if (rec && (rec.stage === 'APPROVED' || rec.approved === true)) {
            // Nichts ändern – entspricht deiner Policy
            throw new Error('Approved records are read-only. Create a new record or revert first.');
        }

        // Sales-Bonus ausschließlich aus Orders (orderBonus) – NICHT aus totalSales
        const bonusFromSales = await OrderService.sumOrderBonusByYear(numSid, numYear);

        if (!rec) {
            rec = new PerformanceRecord({
                sid: numSid,
                year: numYear,
                customerSatisfaction: rec?.customerSatisfaction ?? null,
                totalSales: null,                   // optional – kein Einfluss mehr auf Bonus
                bonusFromSales,                     // ← Summe aus Orders
                bonusFromSatisfaction: 0,
                totalBonus: null,
                stage: 'DRAFT',
            });
        } else {
            rec.bonusFromSales = bonusFromSales;   // nur dieses Feld anfassen
        }

        await rec.save();
        return rec;
    },




    async setCustomerSatisfaction(sid, year, { value, byUserId = 'user', byRole = 'HR', comment = '' }) {
        const rec = await PerformanceRecord.findOne({ sid: Number(sid), year: Number(year) });
        if (!rec) throw new Error('Performance record not found');
        if (rec.stage === 'APPROVED' || rec.approved === true) throw new Error('Approved records are read-only.');

        rec.customerSatisfaction = Number(value);
        rec.bonusFromSatisfaction = computeSocialBonus(value); // automatische Ableitung
        rec.socialEntry = { byUserId, byRole, at: new Date(), comment };
        rec.stage = 'PENDING_CEO';
        await rec.save();
        return rec;
    },

    async deleteOnePerformance(sid, year) {
        const numSid = Number(sid);
        const numYear = Number(year);
        const deleted = await PerformanceRecord.findOneAndDelete({ sid: numSid, year: numYear });
        if (!deleted) throw new Error('Performance record not found for the given sid and year');
        return deleted;
    },

    async deleteManyPerformances(sid) {
        const numSid = Number(sid);
        const result = await PerformanceRecord.deleteMany({ sid: numSid });
        return result.deletedCount;
    },

    /**
     * CEO-Approve:
     * - setzt stage=APPROVED (idempotent)
     * - lookup employeeId via Salesman(sid)
     * - push Bonus zu OrangeHRM
     * - speichert Push-Metadaten (success/failed)
     */
    async approveByCeo(sid, year, { byUserId = 'ceo', comment = '' } = {}) {
        const numSid = Number(sid);
        const numYear = Number(year);

        const doc = await PerformanceRecord.findOne({ sid: numSid, year: numYear });
        if (!doc) throw new Error('Performance record not found for the given sid and year');
        if (doc.stage === 'REJECTED') throw new Error('Record already rejected');
        if (doc.bonusFromSatisfaction == null) throw new Error('Social bonus not set');

        // Idempotent: Falls bereits approved, nichts mehr ändern.
        if (doc.stage === 'APPROVED' || doc.approved === true) {
            return doc;
        }

        // WICHTIG: Sales-Bonus NICHT aus totalSales ableiten!
        // Wenn noch nicht gesetzt (null/undefined), dann NUR aus Orders-Collection summieren:
        if (doc.bonusFromSales == null) {
            const sumFromOrders = await OrderService.sumOrderBonusByYear(numSid, numYear);
            doc.bonusFromSales = sumFromOrders;
        }

        // Snapshot vor Push
        const total = (doc.bonusFromSales || 0) + (doc.bonusFromSatisfaction || 0);
        doc.totalBonus = toMoney(total);
        doc.stage = 'APPROVED';
        doc.approved = true;
        doc.ceoApproval = { byUserId, byRole: 'CEO', at: new Date(), comment };
        await doc.save();

        // employeeId holen (Writeback)
        const sm = await Salesman.findOne({ sid: numSid }, { employeeId: 1 }).lean();
        if (!sm || !sm.employeeId) {
            // Push nicht möglich → Status auf FAILED setzen, aber Approval bleibt bestehen
            doc.orangeHrm = {
                ...(doc.orangeHrm || {}),
                lastPushedAt: new Date(),
                lastPushedAmount: doc.totalBonus,
                lastPushStatus: 'FAILED',
                lastPushResponse: { error: 'employeeId missing for this salesman – run Orange sync' }
            };
            await doc.save();
            return doc;
        }

        try {
            const resp = await OrangeHrmService.pushBonus(String(sm.employeeId), numYear, doc.totalBonus);
            doc.orangeHrm = {
                lastPushedAt: new Date(),
                lastPushedAmount: doc.totalBonus,
                lastPushStatus: 'SUCCESS',
                lastPushResponse: resp
            };
            await doc.save();
        } catch (e) {
            doc.orangeHrm = {
                ...(doc.orangeHrm || {}),
                lastPushedAt: new Date(),
                lastPushedAmount: doc.totalBonus,
                lastPushStatus: 'FAILED',
                lastPushResponse: { error: e?.message }
            };
            await doc.save();
        }

        return doc;
    },

    /**
     * Re-Push: Bonus erneut zu Orange senden (z. B. nach Sync/Fehler)
     */
    async pushToOrange(sid, year) {
        const numSid = Number(sid);
        const numYear = Number(year);

        const doc = await PerformanceRecord.findOne({ sid: numSid, year: numYear });
        if (!doc) throw new Error('Performance record not found for the given sid and year');
        if (doc.stage !== 'APPROVED' || doc.totalBonus == null) {
            throw new Error('Record not approved or totalBonus missing.');
        }

        const sm = await Salesman.findOne({ sid: numSid }, { employeeId: 1 }).lean();
        if (!sm || !sm.employeeId) throw new Error('employeeId missing for this salesman');

        const resp = await OrangeHrmService.pushBonus(String(sm.employeeId), numYear, doc.totalBonus);
        doc.orangeHrm = {
            lastPushedAt: new Date(),
            lastPushedAmount: doc.totalBonus,
            lastPushStatus: 'SUCCESS',
            lastPushResponse: resp
        };
        await doc.save();
        return doc;
    }
};

module.exports = PerformanceService;
