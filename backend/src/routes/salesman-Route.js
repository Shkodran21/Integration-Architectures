const express = require('express');
const SalesmanController = require('../controller/salesman-controller');
const router = express.Router();

router.get('/', SalesmanController.getAllSalesmen);
router.get('/:sID', SalesmanController.getSalesmanBySID); // Suche über sID
router.post('/', SalesmanController.createSalesman);
router.put('/:sID', SalesmanController.updateSalesman); // Update über sID
router.delete('/:sID', SalesmanController.deleteSalesman); // Löschen über sID

module.exports = router;
