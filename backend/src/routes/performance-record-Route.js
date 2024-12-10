const express = require('express');
const PerformanceController = require('../controller/performance-record-controller');
const router = express.Router();

router.get('/', PerformanceController.getAllPerformances);
router.get('/salesman/:sID', PerformanceController.getPerformancesBySalesmanSID);
router.post('/', PerformanceController.createPerformance);
router.put('/:sID/:year', PerformanceController.updatePerformance);
router.delete('/:sID/:year', PerformanceController.deleteOnePerformance); // Löscht eine Performance
router.delete('/:sID', PerformanceController.deleteManyPerformances); // Löscht alle Performances für einen sID

module.exports = router;
