const express = require('express');
const PerformanceController = require('../controller/performance-record-controller');
const { checkAuthorization } = require('../middlewares/auth-middleware');

const router = express.Router();

// GET /api/performance-record
router.get('/', PerformanceController.getAllPerformances);

// GET /api/performance-record/salesman/:sid
router.get('/salesman/:sid', PerformanceController.getPerformancesBySalesmansid);

// POST /api/performance-record
router.post('/', PerformanceController.createPerformance);

// PUT /api/performance-record/:sid/:year
router.put('/:sid/:year', PerformanceController.updatePerformance);

// DELETE /api/performance-record/:sid/:year
router.delete('/:sid/:year', PerformanceController.deleteOnePerformance);

// DELETE /api/performance-record/:sid
router.delete('/:sid', PerformanceController.deleteManyPerformances);

// POST /api/performance-record/:sid/:year/approve  (only CEO)
router.post('/:sid/:year/approve', checkAuthorization(true), PerformanceController.approveByCeo);

module.exports = router;
