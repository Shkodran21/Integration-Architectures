const PerformanceService = require('../services/performance-record-service');

const PerformanceController = {

    async getAllPerformances(req, res) {
        try {
            const { stage } = req.query || {};
            const rows = await PerformanceService.getAllPerformances({ stage });
            res.json(rows);
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    },

    async getPerformancesBySalesmansid(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (Number.isNaN(sid)) return res.status(400).json({ error: 'sid must be a number' });
            const rows = await PerformanceService.getPerformancesBySalesmansid(sid);
            if (!rows.length) return res.status(404).json({ message: 'No performance records found for this salesman' });
            res.json(rows);
        } catch (e) {
            res.status(500).json({ error: e.message });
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
            const {sid, year} = req.params;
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
            const {sid, year} = req.params;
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
            const sid = parseInt(req.params.sid, 10);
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

    async recomputeSalesBonus(req, res) {
        try {
            const sid  = Number(req.params.sid);
            const year = Number(req.params.year);
            const doc = await PerformanceService.recomputeSalesBonus(sid, year);
            res.json({
                record: doc,
                totals: { sales: doc.bonusFromSales ?? 0, social: doc.bonusFromSatisfaction ?? 0, total: doc.pendingTotal }
            });
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    },

    async setCustomerSatisfaction(req, res) {
        try {
            const sid  = Number(req.params.sid);
            const year = Number(req.params.year);
            const { value, comment } = req.body || {};
            if (typeof value !== 'number' || value < 0) return res.status(400).json({ error: 'value must be a non-negative number' });

            const user = req.session?.user || { username: 'system', isAdmin: true };
            const role = user.role || (user.isAdmin ? 'CEO' : 'HR');
            const doc = await PerformanceService.setCustomerSatisfaction(sid, year,
                {value, byUserId: String(user.username || 'admin'), byRole: role, comment: comment || ''});

            res.json({
                record: doc,
                totals: { sales: doc.bonusFromSales ?? 0, social: doc.bonusFromSatisfaction ?? 0, total: doc.pendingTotal }
            });
        } catch (err) {
            res.status(400).json({ error: err.message });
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

    async pushToOrange(req, res) {
        try {
            const { sid, year } = req.params;
            const doc = await PerformanceService.pushToOrange(sid, year);
            res.json(doc);
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    },

    async getMyPerformances(req, res) {
        try {
            const sid = req?.session?.user?.sid;
            if (!sid && sid !== 0) {
                return res.status(404).json({ error: 'No Salesman sid mapped to your account' });
            }
            const rows = await PerformanceService.getPerformancesBySalesmansid(Number(sid));
            res.json(rows);
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    },

};

module.exports = PerformanceController;
