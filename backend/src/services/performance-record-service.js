const PerformanceRecord = require('../models/performance-record-model');
const Salesman = require('../models/salesman-model');

const PerformanceService = {

    async getAllPerformances() {
        try {
            return await PerformanceRecord.find();
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async getPerformancesBySalesmansid(sid) {
        try {
            return await PerformanceRecord.find({ sid });
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async createPerformance(data) {
        try {
            const salesman = await Salesman.findOne({ sid: data.sid });
            if (!salesman) {
                throw new Error('Invalid sid. Salesman does not exist.');
            }

            const bonusFromSatisfaction = data.customerSatisfaction * 1000;
            const bonusFromSales = data.totalSales * 0.01;
            const totalBonus = bonusFromSatisfaction + bonusFromSales;

            const newPerformance = new PerformanceRecord({
                ...data,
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

            if (!record) {
                console.log(`Kein Eintrag für SID ${sid}, Jahr ${year} – Neuer wird erstellt`);

                const bonusFromSatisfaction = data.customerSatisfaction * 1000;
                const bonusFromSales = data.totalSales * 0.01;
                const totalBonus = bonusFromSatisfaction + bonusFromSales;

                record = new PerformanceRecord({
                    sid,
                    year,
                    customerSatisfaction: data.customerSatisfaction,
                    totalSales: data.totalSales,
                    bonusFromSatisfaction,
                    bonusFromSales,
                    totalBonus,
                });

                await record.save();
                return record;
            }

            const updatedCustomerSatisfaction = data.customerSatisfaction ?? record.customerSatisfaction;
            const updatedTotalSales = data.totalSales ?? record.totalSales;

            const bonusFromSatisfaction = updatedCustomerSatisfaction * 1000;
            const bonusFromSales = updatedTotalSales * 0.01;
            const totalBonus = bonusFromSatisfaction + bonusFromSales;

            record.customerSatisfaction = updatedCustomerSatisfaction;
            record.totalSales = updatedTotalSales;
            record.bonusFromSatisfaction = bonusFromSatisfaction;
            record.bonusFromSales = bonusFromSales;
            record.totalBonus = totalBonus;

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
            if (!deletedPerformance) {
                throw new Error('Performance record not found for the given sid and year');
            }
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
};

module.exports = PerformanceService;
