const SalesmanService = require('../services/salesman-service');
const Salesman = require('../models/salesman-model');

    // Hilfsfunktion: Eingaben normalisieren und vereinheitlichen
    function normalizeSalesmanInput(raw) {
    const body = { ...raw };

    // Rolle vereinheitlichen
    if (body.role) body.role = String(body.role).toLowerCase();

    // Legacy-Felder mappen
    if (body.firstname && !body.firstName) body.firstName = body.firstname;
    if (body.name && !body.lastName) body.lastName = body.name;

    // sid aus sid | code | governmentId ableiten (code/governmentId sind fachlich gleich)
    const sidCandidate = body.sid ?? body.code ?? body.governmentId;
    if (sidCandidate !== undefined && sidCandidate !== null) {
        const numSid = Number(sidCandidate);
        if (!Number.isNaN(numSid)) body.sid = numSid;
        else delete body.sid; // ungültig -> nicht setzen
    }

    // employeeId (für Orange-Writeback) als String
    if (body.employeeId != null) body.employeeId = String(body.employeeId).trim();

    // Aliasse nicht speichern
    delete body.code;
    delete body.governmentId;
    delete body.firstname;
    delete body.name;

    return body;
}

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
            if (!allow.includes(role)) return res.status(400).json({ message: 'Ungültige Rolle' });

            const list = await Salesman.find({ role }).sort({ lastName: 1, firstName: 1 }).lean();
            res.status(200).json(list);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async getEmployeeBySid(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (Number.isNaN(sid)) return res.status(400).json({ message: 'Ungültige sid' });

            const doc = await Salesman.findOne({ sid }).lean();
            if (!doc) return res.status(404).json({ message: 'Mitarbeiter nicht gefunden' });

            res.status(200).json(doc);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async getEmployeeIdBySid(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (Number.isNaN(sid)) return res.status(400).json({ message: 'Ungültige sid' });

            const employeeId = await SalesmanService.getEmployeeIdBySid(sid);
            res.status(200).json({ sid, employeeId });
        } catch (error) {
            res.status(error.status || 500).json({ error: error.message });
        }
    }

    async createSalesman(req, res) {
        try {
            const allow = ['sales', 'ceo', 'hr', 'other'];
            const payload = normalizeSalesmanInput(req.body);

            if (payload.role && !allow.includes(payload.role)) {
                return res.status(400).json({ message: 'Ungültige Rolle' });
            }
            if (payload.sid == null || Number.isNaN(Number(payload.sid))) {
                return res.status(400).json({ message: 'sid (Number) ist erforderlich' });
            }

            const salesman = await SalesmanService.createSalesman(payload);
            res.status(201).json(salesman);
        } catch (error) {
            res.status(error.status || 500).json({ error: error.message });
        }
    }

    async updateSalesman(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (Number.isNaN(sid)) return res.status(400).json({ message: 'Ungültige sid' });

            const allow = ['sales', 'ceo', 'hr', 'other'];
            const payload = normalizeSalesmanInput(req.body);

            // sid darf NICHT über Body geändert werden (Pfadparam ist führend)
            delete payload.sid;

            if (payload.role && !allow.includes(payload.role)) {
                return res.status(400).json({ message: 'Ungültige Rolle' });
            }

            const salesman = await SalesmanService.updateSalesman(sid, payload);
            if (!salesman) return res.status(404).json({ message: 'Mitarbeiter nicht gefunden' });

            res.status(200).json(salesman);
        } catch (error) {
            res.status(error.status || 500).json({ error: error.message });
        }
    }

    async deleteSalesman(req, res) {
        try {
            const sid = Number(req.params.sid);
            if (Number.isNaN(sid)) return res.status(400).json({ message: 'Ungültige sid' });

            const salesman = await SalesmanService.deleteSalesman(sid);
            if (!salesman) return res.status(404).json({ message: 'Mitarbeiter nicht gefunden' });

            res.status(200).json({ message: 'Mitarbeiter erfolgreich gelöscht' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = new SalesmanController();
