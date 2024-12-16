const orangeHrmService = require('../services/orange-hrm-service');

class OrangeHrmController {

    static async getBearerToken(req, res) {
        try {
            const token = await orangeHrmService.getBearerToken();
            res.status(200).json({token});
        } catch (error) {
            console.error('Error in controller while fetching Bearer Token:', error.message);
            res.status(500).json({error: 'Failed to fetch Bearer Token'});
        }
    }

    static async fetchEmployees(req, res) {
        try {
            const employees = await orangeHrmService.fetchEmployees();
            res.status(200).json(employees);
        } catch (error) {
            console.error('Error in controller while fetching employees:', error.message);
            res.status(500).json({ error: 'Failed to fetch employees' });
        }
    }
}

module.exports = OrangeHrmController;
