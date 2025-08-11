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

    async getPerformancesBySalesmansid(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (Number.isNaN(sid)) return res.status(400).json({ error: 'sid must be a number' });
            const performances = await PerformanceService.getPerformancesBySalesmansid(sid);
            if (!performances.length) return res.status(404).json({ message: 'No performance records found for this salesman' });
            res.json(performances);
        } catch (err) {
            res.status(500).json({ error: err.message });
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
            const {sid, year} = req.params; // Extrahiere sid und year aus den URL-Parametern
            const updatedPerformance = await PerformanceService.updatePerformance(sid, year, req.body);
            if (!updatedPerformance) {
                return res.status(404).json({message: 'Performance record not found for the given sid and year'});
            }
            res.json(updatedPerformance);
        } catch (err) {
            res.status(400).json({error: err.message});
        }
    },

    async deleteOnePerformance(req, res) {
        try {
            const {sid, year} = req.params; // Extrahiere sid und year aus den URL-Parametern
            const deletedPerformance = await PerformanceService.deleteOnePerformance(sid, year);
            if (!deletedPerformance) {
                return res.status(404).json({message: 'Performance record not found for the given sid and year'});
            }
            res.json({message: 'Performance record deleted successfully', performance: deletedPerformance});
        } catch (err) {
            res.status(500).json({error: err.message});
        }
    },

    async deleteManyPerformances(req, res) {
        try {
            const sid = parseInt(req.params.sid, 10); // Konvertiere sid zu einer Zahl
            if (isNaN(sid)) {
                return res.status(400).json({error: 'Invalid sid. Must be a number.'});
            }

            const deletedCount = await PerformanceService.deleteManyPerformances(sid);
            if (deletedCount === 0) {
                return res.status(404).json({message: 'No performance records found for the given sid'});
            }
            res.json({message: `${deletedCount} performance records deleted successfully`});
        } catch (err) {
            res.status(500).json({error: err.message});
        }
    },

    async approveByCeo(req, res) {
        try {
            const { sid, year } = req.params;
            const comment = req.body?.comment || '';
            const byUserId = req.session?.user?.username || 'ceo';
            const doc = await PerformanceService.approveByCeo(sid, year, { byUserId, comment });
            res.json(doc);
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    },

};

module.exports = PerformanceController;
