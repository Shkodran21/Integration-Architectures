const express = require('express');
const OrangeHrmController = require('../controller/orange-hrm-Controller');
const { syncSalesmenFromOrangeHRM } = require('../services/orangehrm-sync-service');

const router = express.Router();

// GET employees
router.get('/employees', OrangeHrmController.fetchEmployees);

// GET token
router.get('/token', OrangeHrmController.getBearerToken);

// POST bonus
router.post('/bonus', OrangeHrmController.pushBonus);

// POST sync-salesmen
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
