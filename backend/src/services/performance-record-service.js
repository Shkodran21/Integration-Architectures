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

    async getPerformancesBySalesmanSID(sID) {
        try {
            return await PerformanceRecord.find({sID}); // Suche über sID
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async createPerformance(data) {
        try {
            const salesman = await Salesman.findOne({sID: data.sID}); // Suche nach sID
            if (!salesman) {
                throw new Error('Invalid sID. Salesman does not exist.');
            }
            const newPerformance = new PerformanceRecord(data);
            return await newPerformance.save();
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async updatePerformance(sID, year, data) {
        try {
            const updatedPerformance = await PerformanceRecord.findOneAndUpdate(
                {sID, year}, // Filter nach sID und year
                data,          // Aktualisierungsdaten
                {new: true}   // Rückgabe des aktualisierten Dokuments
            );
            if (!updatedPerformance) {
                throw new Error('Performance record not found for the given sID and year');
            }
            return updatedPerformance;
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async deleteOnePerformance(sID, year) {
        try {
            const deletedPerformance = await PerformanceRecord.findOneAndDelete({sID, year});
            if (!deletedPerformance) {
                throw new Error('Performance record not found for the given sID and year');
            }
            return deletedPerformance;
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async deleteManyPerformances(sID) {
        try {
            const result = await PerformanceRecord.deleteMany({sID});
            return result.deletedCount; // Gibt die Anzahl der gelöschten Records zurück
        } catch (err) {
            throw new Error(err.message);
        }
    },
};

module.exports = PerformanceService;
