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

            // Bonusberechnung (reproduzierbar)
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
            // Bestehenden Eintrag suchen, um aktuelle Werte zu haben
            const existing = await PerformanceRecord.findOne({ sid, year });
            if (!existing) throw new Error('Performance record not found for the given sid and year');

            // Entweder neue Werte verwenden (wenn übergeben) oder bestehende aus DB
            const updatedCustomerSatisfaction = data.customerSatisfaction ?? existing.customerSatisfaction;
            const updatedTotalSales = data.totalSales ?? existing.totalSales;

            // Bonusberechnung auf Basis der gültigen Daten (immer aktuell!)
            data.bonusFromSatisfaction = updatedCustomerSatisfaction * 1000;
            data.bonusFromSales = updatedTotalSales * 0.01;
            data.totalBonus = data.bonusFromSatisfaction + data.bonusFromSales;

            // Update durchführen
            const updatedPerformance = await PerformanceRecord.findOneAndUpdate(
                { sid, year },
                data,
                { new: true }
            );

            return updatedPerformance;
        } catch (err) {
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
