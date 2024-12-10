const express = require('express');
const openCrxController = require('../controller/open-crx-Controller');
const router = express.Router();


router.get('/accounts', openCrxController.getAccounts);
router.get('/salesOrders', openCrxController.getSalesOrders);
router.get('/positions/:salesOrderId', openCrxController.getPositions);


module.exports = router;
