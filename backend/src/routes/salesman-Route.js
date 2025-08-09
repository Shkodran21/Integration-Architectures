const express = require('express');
const SalesmanController = require('../controller/salesman-controller');
const router = express.Router();

router.get('/', SalesmanController.getAllEmployees);
router.get('/role/:role', SalesmanController.getEmployeesByRole);
router.get('/:sid', SalesmanController.getEmployeeBySid);
router.post('/', SalesmanController.createSalesman);
router.put('/:sid', SalesmanController.updateSalesman);
router.delete('/:sid', SalesmanController.deleteSalesman);

module.exports = router;
