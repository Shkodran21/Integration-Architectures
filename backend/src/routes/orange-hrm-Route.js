const express = require('express');
const OrangeHrmController = require('../controller/orange-hrm-Controller');

const router = express.Router();


/**
 * @swagger
 * /orangehrm/employees:
 *   get:
 *     summary: "Fetch Employees from OrangeHRM"
 *     description: "Ruft alle Mitarbeiter aus OrangeHRM ab."
 *     responses:
 *       200:
 *         description: "Liste der Mitarbeiter."
 *         content:
 *           application/json:
 *             example:
 *               - id: "EMP123"
 *                 fullName: "Jane Doe"
 *                 department: "IT"
 *                 email: "jane.doe@example.com"
 */

// Endpoint for fetching employees
router.get('/employees', OrangeHrmController.fetchEmployees);
// Route to fetch Bearer Token
router.get('/token', OrangeHrmController.getBearerToken);


module.exports = router;
