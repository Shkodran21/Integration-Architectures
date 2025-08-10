const orangeHrmService = require('../services/orange-hrm-service');

class OrangeHrmController {
    // ===== Auth-Token holen =====
    async getBearerToken(_req, res) {
        try {
            const token = await orangeHrmService.getBearerToken();
            res.status(200).json({ token });
        } catch (error) {
            console.error('Error in getBearerToken:', error);
            res.status(500).json({ error: 'Failed to fetch Bearer Token' });
        }
    }

    // ===== Alle Mitarbeiter aus OrangeHRM holen =====
    async fetchEmployees(_req, res) {
        try {
            const employees = await orangeHrmService.fetchEmployees();
            res.status(200).json(employees);
        } catch (error) {
            console.error('Error in fetchEmployees:', error);
            res.status(500).json({ error: 'Failed to fetch employees' });
        }
    }


    // ===== BONUS nach OrangeHRM schreiben =====

    async pushBonus(req, res) {
        try {
            const employeeId = req.body.employeeId ?? req.params.employeeId;
            const year = Number(req.body.year ?? req.params.year);
            const value = Number(req.body.value ?? req.params.value);

            if (!employeeId) {
                return res.status(400).json({ error: 'employeeId ist erforderlich (OrangeHRM-Employee-ID, nicht sid)' });
            }
            if (!Number.isFinite(year)) {
                return res.status(400).json({ error: 'year ist ungültig oder fehlt' });
            }
            if (!Number.isFinite(value)) {
                return res.status(400).json({ error: 'value ist ungültig oder fehlt' });
            }

            const result = await orangeHrmService.pushBonus(employeeId, year, value);
            return res.status(200).json({ ok: true, result });
        } catch (error) {
            console.error('Error in pushBonus:', error);
            const status = error.response?.status || 500;
            // gib ggf. die Serverantwort von OHRM mit aus, wenn vorhanden
            const data = error.response?.data;
            return res.status(status).json({
                error: 'Failed to push bonus to OrangeHRM',
                details: data || error.message
            });
        }
    }
}

module.exports = new OrangeHrmController();
