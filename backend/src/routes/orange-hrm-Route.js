const express = require('express');
const OrangeHrmController = require('../controller/orange-hrm-Controller');
const { syncSalesmenFromOrangeHRM } = require('../services/orangehrm-sync-service');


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


/**
 * @swagger
 * /orangehrm/sync-salesmen:
 *   post:
 *     summary: "Sync Salesmen from OrangeHRM"
 *     description: "Holt Mitarbeiter aus OrangeHRM und upsertet sie in die lokale 'salesman'-Collection."
 *     responses:
 *       200:
 *         description: "Sync erfolgreich."
 */

// Upsert-Sync der Salesmen aus OrangeHRM
router.post('/sync-salesmen', async (req, res) => {
    try {
        const result = await syncSalesmenFromOrangeHRM();
        res.status(200).json({ message: 'Salesmen sync completed', ...result });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});



module.exports = router;
