const PerformanceService = require('../services/performance-record-service');

const PerformanceController = {
    async getAllPerformances(req, res) {
        try {
            const performances = await PerformanceService.getAllPerformances();
            res.json(performances);
        } catch (err) {
            res.status(500).json({error: err.message});
        }
    },

    async getPerformancesBySalesmanSID(req, res) {
        try {
            const performances = await PerformanceService.getPerformancesBySalesmanSID(req.params.sID);
            if (performances.length === 0) {
                return res.status(404).json({message: 'No performance records found for this salesman'});
            }
            res.json(performances);
        } catch (err) {
            res.status(500).json({error: err.message});
        }
    },

    async createPerformance(req, res) {
        try {
            const newPerformance = await PerformanceService.createPerformance(req.body);
            res.status(201).json(newPerformance);
        } catch (err) {
            res.status(400).json({error: err.message});
        }
    },

    async updatePerformance(req, res) {
        try {
            const {sID, year} = req.params; // Extrahiere sID und year aus den URL-Parametern
            const updatedPerformance = await PerformanceService.updatePerformance(sID, year, req.body);
            if (!updatedPerformance) {
                return res.status(404).json({message: 'Performance record not found for the given sID and year'});
            }
            res.json(updatedPerformance);
        } catch (err) {
            res.status(400).json({error: err.message});
        }
    }
    ,

    async deleteOnePerformance(req, res) {
        try {
            const {sID, year} = req.params; // Extrahiere sID und year aus den URL-Parametern
            const deletedPerformance = await PerformanceService.deleteOnePerformance(sID, year);
            if (!deletedPerformance) {
                return res.status(404).json({message: 'Performance record not found for the given sID and year'});
            }
            res.json({message: 'Performance record deleted successfully', performance: deletedPerformance});
        } catch (err) {
            res.status(500).json({error: err.message});
        }
    },

    async deleteManyPerformances(req, res) {
        try {
            const sID = parseInt(req.params.sID, 10); // Konvertiere sID zu einer Zahl
            if (isNaN(sID)) {
                return res.status(400).json({error: 'Invalid sID. Must be a number.'});
            }

            const deletedCount = await PerformanceService.deleteManyPerformances(sID);
            if (deletedCount === 0) {
                return res.status(404).json({message: 'No performance records found for the given sID'});
            }
            res.json({message: `${deletedCount} performance records deleted successfully`});
        } catch (err) {
            res.status(500).json({error: err.message});
        }
    },

};

module.exports = PerformanceController;
