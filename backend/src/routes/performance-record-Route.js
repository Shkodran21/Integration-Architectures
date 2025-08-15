const express = require('express');
const PerformanceController = require('../controller/performance-record-controller');
const { checkAuthorization } = require('../middlewares/auth-middleware');

const router = express.Router();

// Salesman: only own records
router.get('/me', checkAuthorization(['SALES']), PerformanceController.getMyPerformances);

// List all (optional filter ?stage=...)
router.get('/', PerformanceController.getAllPerformances);

// By Salesman sid
router.get('/salesman/:sid', PerformanceController.getPerformancesBySalesmansid);

// Create
router.post('/', PerformanceController.createPerformance);

// Update one
router.put('/:sid/:year', PerformanceController.updatePerformance);

// Delete one
router.delete('/:sid/:year', PerformanceController.deleteOnePerformance);

// Delete many by sid
router.delete('/salesman/:sid', PerformanceController.deleteManyPerformances);

// Recompute sales bonus (HR/CEO)
router.post('/:sid/:year/sales/recompute', checkAuthorization(['HR','CEO']), PerformanceController.recomputeSalesBonus);

// Set customer satisfaction (HR/CEO)
router.patch('/:sid/:year/satisfaction', checkAuthorization(['HR','CEO']), PerformanceController.setCustomerSatisfaction);

// CEO Approve
router.post('/:sid/:year/approve', checkAuthorization(['CEO']), PerformanceController.approveByCeo);

// Manual push to OrangeHRM
router.post('/:sid/:year/push', checkAuthorization(['CEO']), PerformanceController.pushToOrange);

module.exports = router;
