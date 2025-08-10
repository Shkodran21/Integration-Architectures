const express = require('express');
const openCrxController = require('../controller/open-crx-Controller');

const router = express.Router();



//Route to fetch accounts
router.get('/accounts', openCrxController.getAccounts);

//Route to fetch salesOrders
router.get('/sales-orders', openCrxController.getSalesOrders);

//Route to fetch Positions from sid
router.get('/positions/:salesOrderId', openCrxController.getPositions);

module.exports = router;
