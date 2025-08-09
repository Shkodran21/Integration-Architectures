const SalesmanService = require('../services/salesman-service');
const Salesman = require('../models/salesman-model');

class SalesmanController {
    async getAllEmployees(_req, res) {
        try {
            const list = await Salesman.find({}).sort({ lastName: 1, firstName: 1 }).lean();
            res.status(200).json(list);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async getEmployeesByRole(req, res) {
        try {
            const allow = ['sales', 'ceo', 'hr', 'other'];
            const role = String(req.params.role || '').toLowerCase();
            if (!allow.includes(role)) {
                return res.status(400).json({ message: 'Ungültige Rolle' });
            }
            const list = await Salesman.find({ role }).sort({ lastName: 1, firstName: 1 }).lean();
            res.status(200).json(list);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async getEmployeeBySid(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (isNaN(sid)) {
                return res.status(400).json({ message: 'Ungültige sid' });
            }
            const doc = await Salesman.findOne({ sid }).lean();
            if (!doc) {
                return res.status(404).json({ message: 'Mitarbeiter nicht gefunden' });
            }
            res.status(200).json(doc);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async createSalesman(req, res) {
        try {
            // Optional: leichte Sanitization/Mapping
            if (req.body.role) req.body.role = String(req.body.role).toLowerCase();
            const allow = ['sales', 'ceo', 'hr', 'other'];
            if (req.body.role && !allow.includes(req.body.role)) {
                return res.status(400).json({ message: 'Ungültige Rolle' });
            }

            // Falls noch altes Frontend: mappe name/firstname -> lastName/firstName
            if (req.body.firstname && !req.body.firstName) req.body.firstName = req.body.firstname;
            if (req.body.name && !req.body.lastName) req.body.lastName = req.body.name;

            const salesman = await SalesmanService.createSalesman(req.body);
            res.status(201).json(salesman);
        } catch (error) {
            res.status(error.status || 500).json({ error: error.message });
        }
    }

    async updateSalesman(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (isNaN(sid)) {
                return res.status(400).json({ message: 'Ungültige sid' });
            }
            if (req.body.role) req.body.role = String(req.body.role).toLowerCase();

            const salesman = await SalesmanService.updateSalesman(sid, req.body);
            if (!salesman) {
                return res.status(404).json({ message: 'Mitarbeiter nicht gefunden' });
            }
            res.status(200).json(salesman);
        } catch (error) {
            res.status(error.status || 500).json({ error: error.message });
        }
    }

    async deleteSalesman(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (isNaN(sid)) {
                return res.status(400).json({ message: 'Ungültige sid' });
            }
            const salesman = await SalesmanService.deleteSalesman(sid);
            if (!salesman) {
                return res.status(404).json({ message: 'Mitarbeiter nicht gefunden' });
            }
            res.status(200).json({ message: 'Mitarbeiter erfolgreich gelöscht' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = new SalesmanController();
