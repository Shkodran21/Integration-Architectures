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
            return await PerformanceRecord.find({sid}); // Suche über sid
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async createPerformance(data) {
        try {
            const salesman = await Salesman.findOne({sid: data.sid}); // Suche nach sid
            if (!salesman) {
                throw new Error('Invalid sid. Salesman does not exist.');
            }
            const newPerformance = new PerformanceRecord(data);
            return await newPerformance.save();
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async updatePerformance(sid, year, data) {
        try {
            const updatedPerformance = await PerformanceRecord.findOneAndUpdate(
                {sid, year}, // Filter nach sid und year
                data,          // Aktualisierungsdaten
                {new: true}   // Rückgabe des aktualisierten Dokuments
            );
            if (!updatedPerformance) {
                throw new Error('Performance record not found for the given sid and year');
            }
            return updatedPerformance;
        } catch (err) {
            throw new Error(err.message);
        }
    },

    async deleteOnePerformance(sid, year) {
        try {
            const deletedPerformance = await PerformanceRecord.findOneAndDelete({sid, year});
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
            const result = await PerformanceRecord.deleteMany({sid});
            return result.deletedCount; // Gibt die Anzahl der gelöschten Records zurück
        } catch (err) {
            throw new Error(err.message);
        }
    },
};

module.exports = PerformanceService;
