const PerformanceRecord = require('../models/performance-record-model');
const Salesman = require('../models/salesman-model');
const OrangeHrmService = require('../services/orange-hrm-service');
const OpenCRXService = require('../services/open-crx-service'); //

const SAT_FACTOR   = 50;      // € pro Punkt (wie ursprünglich)
const SALES_FACTOR = 0.05;    // 5% vom Umsatz

const toMoney = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function computeSalesBonus(totalSales = 0) {
    return toMoney((totalSales || 0) * SALES_FACTOR);
}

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
        { $addFields: {
                pendingTotal: { $add: [
                        { $ifNull: ['$bonusFromSales', 0] },
                        { $ifNull: ['$bonusFromSatisfaction', 0] }
                    ] }
            } },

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

            const sid  = Number(data.sid);
            const year = Number(data.year);
            const ts   = Number(data.totalSales ?? 0);

            const newPerformance = new PerformanceRecord({
                sid,
                year,
                totalSales: ts,
                customerSatisfaction: null,
                bonusFromSales: computeSalesBonus(ts),
                bonusFromSatisfaction: 0,
                totalBonus: null,
                remarks: typeof data.remarks === 'string' ? data.remarks : '',
                stage: 'DRAFT'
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
            const ts = Number(data.totalSales ?? record?.totalSales ?? 0);

            if (!record) {
                record = new PerformanceRecord({
                    sid: numSid,
                    year: numYear,
                    customerSatisfaction: null,
                    totalSales: ts,
                    bonusFromSales: computeSalesBonus(ts),
                    bonusFromSatisfaction: 0,
                    totalBonus: null,                 // Snapshot erst bei CEO-Approve
                    remarks: typeof data.remarks === 'string' ? data.remarks : '',
                    stage: 'DRAFT'
                });
            } else {
                // Schutz: freigegebene Datensätze nicht mehr änderbar
                if (record.stage === 'APPROVED') {
                    throw new Error('Approved records are read-only. Create a new record or revert first.');
                }

                record.totalSales     = ts;
                record.bonusFromSales = computeSalesBonus(ts);

                if ('remarks' in data) record.remarks = data.remarks;
            }

            await record.save();
            return record;
        } catch (err) {
            console.error("Fehler beim Update/Insert eines Performance-Datensatzes:", err.message);
            throw new Error(err.message);
        }
    },


    async recomputeSalesBonus(sid, year) {
        const numSid = Number(sid);
        const numYear = Number(year);
        const from = new Date(Date.UTC(numYear, 0, 1));
        const to   = new Date(Date.UTC(numYear, 11, 31, 23, 59, 59, 999));

        // OpenCRX Orders laden und nach sid/year filtern
        const orders = await OpenCRXService.fetch_SalesOrders(); // nutzt filterSalesOrders()
        const ownOrders = (orders || []).filter(o => {
            const salesGovId = Number(o?.salesman?.governmentId || NaN);
            const createdAt  = o?.createdAt ? new Date(o.createdAt) : null;
            return salesGovId === numSid && createdAt && createdAt >= from && createdAt <= to;
        });

        const totalSales = ownOrders.reduce((acc, o) => acc + Number(o.totalAmount || 0), 0);
        const bonusFromSales = computeSalesBonus(totalSales);

        let rec = await PerformanceRecord.findOne({ sid: numSid, year: numYear });
        if (!rec) {
            rec = new PerformanceRecord({
                sid: numSid, year: numYear,
                customerSatisfaction: 0,
                totalSales,
                bonusFromSales,
                bonusFromSatisfaction: null,
                totalBonus: null,
                stage: 'DRAFT'
            });
        } else {
            rec.totalSales = totalSales;
            rec.bonusFromSales = bonusFromSales;
        }

        await rec.save();
        return rec;
    },

    async setCustomerSatisfaction(sid, year, { value, byUserId='user', byRole='HR', comment='' }) {
        const rec = await PerformanceRecord.findOne({ sid: Number(sid), year: Number(year) });
        if (!rec) throw new Error('Performance record not found');
        if (rec.stage === 'APPROVED') throw new Error('Approved records are read-only.');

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

        // Snapshot vor Push
        const total = (doc.bonusFromSales || 0) + (doc.bonusFromSatisfaction || 0);
        doc.totalBonus = toMoney(total);
        doc.stage = 'APPROVED';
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
        if (doc.stage !== 'APPROVED' || doc.totalBonus == null) {
            throw new Error('Record not approved or totalBonus missing.');
        }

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
