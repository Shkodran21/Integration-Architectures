const express = require('express');
const SalesmanController = require('../controller/salesman-controller');
const router = express.Router();

// Liste
router.get('/', SalesmanController.getAllEmployees);

// Filter
router.get('/role/:role', SalesmanController.getEmployeesByRole);

// 🔑 Helper: employeeId zu sid (für Writeback)
router.get('/:sid/employee-id', SalesmanController.getEmployeeIdBySid);

// CRUD per sid (am Ende lassen!)
router.get('/:sid', SalesmanController.getEmployeeBySid);
router.post('/', SalesmanController.createSalesman);
router.put('/:sid', SalesmanController.updateSalesman);
router.delete('/:sid', SalesmanController.deleteSalesman);

module.exports = router;
