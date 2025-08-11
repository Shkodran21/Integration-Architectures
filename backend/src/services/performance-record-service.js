const PerformanceRecord = require('../models/performance-record-model');
const Salesman = require('../models/salesman-model');
const OrangeHrmService = require('../services/orange-hrm-service');

// === Money utils ===
const toMoney = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const SAT_FACTOR = 50;     // € pro Punkt
const SALES_FACTOR = 0.05; // 5% des Umsatzes

function computeBonuses(customerSatisfaction = 0, totalSales = 0) {
    const rawSat  = customerSatisfaction * SAT_FACTOR;
    const rawSale = totalSales * SALES_FACTOR;
    const bonusFromSatisfaction = toMoney(rawSat);
    const bonusFromSales        = toMoney(rawSale);
    const totalBonus            = toMoney(bonusFromSatisfaction + bonusFromSales);
    return { bonusFromSatisfaction, bonusFromSales, totalBonus };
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
                    { $project: {
                            _id: 0,
                            sid: 1,
                            employeeId: 1,
                            fullName: 1,
                            role: 1,
                            email: 1,
                            isSalesman: 1
                        } }
                ],
                as: 'employee'
            }
        },
        { $unwind: { path: '$employee', preserveNullAndEmptyArrays: true } },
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
                employeeIsSalesman: '$employee.isSalesman'
            }
        }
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

            const cs = data.customerSatisfaction ?? 0;
            const ts = data.totalSales ?? 0;
            const { bonusFromSatisfaction, bonusFromSales, totalBonus } = computeBonuses(cs, ts);

            const newPerformance = new PerformanceRecord({
                ...data,
                customerSatisfaction: cs,
                totalSales: ts,
                bonusFromSatisfaction,
                bonusFromSales,
                totalBonus
            });

            return await newPerformance.save();
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async updatePerformance(sid, year, data) {
        try {
            const numSid = Number(sid);
            const numYear = Number(year);
            let record = await PerformanceRecord.findOne({ sid: numSid, year: numYear });

            const cs = (data.customerSatisfaction ?? record?.customerSatisfaction ?? 0);
            const ts = (data.totalSales ?? record?.totalSales ?? 0);
            const { bonusFromSatisfaction, bonusFromSales, totalBonus } = computeBonuses(cs, ts);

            if (!record) {
                record = new PerformanceRecord({
                    sid: numSid, year: numYear,
                    customerSatisfaction: cs,
                    totalSales: ts,
                    bonusFromSatisfaction,
                    bonusFromSales,
                    totalBonus,
                });
                if ('remarks' in data) record.remarks = data.remarks;
                await record.save();
                return record;
            }

            record.customerSatisfaction = cs;
            record.totalSales = ts;
            record.bonusFromSatisfaction = bonusFromSatisfaction;
            record.bonusFromSales = bonusFromSales;
            record.totalBonus = totalBonus;
            if ('remarks' in data) record.remarks = data.remarks;

            await record.save();
            return record;
        } catch (err) {
            console.error("Fehler beim Update/Insert eines Performance-Datensatzes:", err.message);
            throw new Error(err.message);
        }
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

        // Approve + Audit
        doc.stage = 'APPROVED';
        doc.ceoApproval = { byUserId, byRole: 'CEO', at: new Date(), comment };
        await doc.save(); // idempotent genug – stage bleibt APPROVED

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
    },
};

module.exports = PerformanceService;
