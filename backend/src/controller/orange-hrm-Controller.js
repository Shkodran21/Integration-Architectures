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

    // ===== (Optional) Abteilungen holen =====
    async fetchDepartments(_req, res) {
        try {
            const departments = await orangeHrmService.fetchDepartments();
            res.status(200).json(departments);
        } catch (error) {
            console.error('Error in fetchDepartments:', error);
            res.status(500).json({ error: 'Failed to fetch departments' });
        }
    }
}

module.exports = new OrangeHrmController();
