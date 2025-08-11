const PerformanceRecord = require('../models/performance-record-model');
const Salesman = require('../models/salesman-model');

// === Money utils ===
const toMoney = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const SAT_FACTOR = 50;           // € pro Punkt
const SALES_FACTOR = 0.05;       // 5% des Umsatzes

function computeBonuses(customerSatisfaction = 0, totalSales = 0) {
    // Rohrechnung
    const rawSat  = customerSatisfaction * SAT_FACTOR;
    const rawSale = totalSales * SALES_FACTOR;
    const rawTot  = rawSat + rawSale;

    // Sauber runden
    const bonusFromSatisfaction = toMoney(rawSat);
    const bonusFromSales        = toMoney(rawSale);
    // wichtig: total aus den gerundeten Teilbeträgen bilden, dann erneut runden
    const totalBonus            = toMoney(bonusFromSatisfaction + bonusFromSales);

    return { bonusFromSatisfaction, bonusFromSales, totalBonus };
}

// --- Helper: gemeinsame Pipeline zum Joinen & Projizieren
function aggregatePerformances(match = {}) {
    return PerformanceRecord.aggregate([
        { $match: match },
        {
            $lookup: {
                from: 'salesmen',                 // <- Mongoose-Collection-Name für Salesman
                let: { perfSid: '$sid' },
                pipeline: [
                    { $match: { $expr: { $eq: ['$sid', '$$perfSid'] } } },
                    { $project: {
                            _id: 0,
                            sid: 1,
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

                // Zusatzfelder aus Salesman:
                employeeSid: '$employee.sid',
                employeeFullName: '$employee.fullName',
                employeeRole: '$employee.role',
                employeeEmail: '$employee.email',
                employeeIsSalesman: '$employee.isSalesman'
            }
        }
    ]);
}



const PerformanceService = {
    async getAllPerformances() {
        try {
            return await aggregatePerformances({});
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async getPerformancesBySalesmansid(sid) {
        try {
            const numSid = Number(sid);
            if (Number.isNaN(numSid)) throw new Error('sid must be a number');
            return await aggregatePerformances({ sid: numSid });
        } catch (err) {
            throw new Error(err.message);
        }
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
            let record = await PerformanceRecord.findOne({ sid, year });

            // Werte bestimmen (übergebene > bestehende > 0)
            const cs = (data.customerSatisfaction ?? record?.customerSatisfaction ?? 0);
            const ts = (data.totalSales ?? record?.totalSales ?? 0);
            const { bonusFromSatisfaction, bonusFromSales, totalBonus } = computeBonuses(cs, ts);

            if (!record) {
                record = new PerformanceRecord({
                    sid, year,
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
        try {
            const deletedPerformance = await PerformanceRecord.findOneAndDelete({ sid, year });
            if (!deletedPerformance) throw new Error('Performance record not found for the given sid and year');
            return deletedPerformance;
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async deleteManyPerformances(sid) {
        try {
            const result = await PerformanceRecord.deleteMany({ sid });
            return result.deletedCount;
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async approveByCeo(sid, year, { byUserId = 'ceo', comment = '' } = {}) {
        // Record finden
        const doc = await PerformanceRecord.findOne({ sid: Number(sid), year: Number(year) });
        if (!doc) {
            throw new Error('Performance record not found for the given sid and year');
        }
        if (doc.stage === 'APPROVED') {
            return doc; // idempotent
        }
        if (doc.stage === 'REJECTED') {
            throw new Error('Record already rejected');
        }

        // Freigabe merken
        doc.stage = 'APPROVED';
        doc.ceoApproval = {
            byUserId,
            byRole: 'CEO',     // für späteren RBAC/Anzeige
            at: new Date(),
            comment
        };

        // Erst speichern, dann nach OrangeHRM pushen
        await doc.save();

        try {
            // In deinem Service existiert pushBonus(employeeId, year, value)
            // employeeId == sid (so ist es im Projekt gemappt)
            const resp = await OrangeHrmService.pushBonus(doc.sid, doc.year, doc.totalBonus);

            doc.orangeHrm = {
                lastPushedAt: new Date(),
                lastPushedAmount: doc.totalBonus,
                lastPushStatus: 'SUCCESS',
                lastPushResponse: resp
            };
            await doc.save();
        } catch (e) {
            // Fehler protokollieren, aber Approval bleibt bestehen
            doc.orangeHrm = {
                ...(doc.orangeHrm || {}),
                lastPushedAt: new Date(),
                lastPushedAmount: doc.totalBonus,
                lastPushStatus: 'FAILED',
                lastPushResponse: { error: e?.message }
            };
            await doc.save();
            // optional: throw weitergeben, wenn du im Controller 500 senden willst
        }

        return doc;
    },
};

module.exports = PerformanceService;
