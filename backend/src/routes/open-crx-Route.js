const express = require('express');
const openCrxController = require('../controller/open-crx-Controller');

const router = express.Router();


/**
 * @swagger
 * /opencrx/accounts:
 *   get:
 *     summary: "Fetch all Accounts from OpenCRX"
 *     description: "Ruft alle Accounts aus OpenCRX ab."
 *     responses:
 *       200:
 *         description: "Eine Liste der Accounts."
 *         content:
 *           application/json:
 *             example:
 *               - governmentId: "123456"
 *                 fullName: "John Doe"
 *                 vcard: "some-vcard-info"
 *                 accountRating: "5"
 */
//Route to fetch accounts
router.get('/accounts', openCrxController.getAccounts);


/**
 * @swagger
 * /opencrx/salesOrders:
 *   get:
 *     summary: "Fetch Sales Orders from OpenCRX"
 *     description: "Ruft alle SalesOrders aus OpenCRX ab."
 *     responses:
 *       200:
 *         description: "Eine Liste der Sales Orders."
 *         content:
 *           application/json:
 *             example:
 *               - identity: "xri://salesOrder/123"
 *                 name: "Order 123"
 *                 totalAmount: 5000
 *                 customer:
 *                   name: "ABC Corp"
 *                   governmentId: "6789"
 *                 createdAt: "2023-05-01"
 */
//Route to fetch salesOrders
router.get('/salesOrders', openCrxController.getSalesOrders);



//Route to fetch Positions from sID
router.get('/positions/:salesOrderId', openCrxController.getPositions);

module.exports = router;
