const openCrxService = require('../services/open-crx-service');
const config = require('../utils/config');

class openCrxController {
    static async getAccounts(req, res) {
        try {
            const accounts = await openCrxService.fetch_Accounts();
            res.status(200).json(accounts);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    static async getSalesOrders(req, res) {
        try {
            const salesOrders = await openCrxService.fetch_SalesOrders();
            res.status(200).json(salesOrders);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    static async getPositions(req, res) {
        try {
            const { salesOrderId } = req.params;

            if (!salesOrderId || /[\/:]/.test(salesOrderId)) {
                return res.status(400).json({
                    error: 'salesOrderId muss die reine UUID sein (z.B. 9DTSXR06DLHPM0EBHQA5MAZ7J)'
                });
            }

            const salesOrderHref =
                `${config.openCRX.baseUrl}org.opencrx.kernel.contract1/provider/CRX/segment/Standard/salesOrder/${salesOrderId}`;

            const positions = await openCrxService.fetch_Positions(salesOrderHref);
            res.status(200).json(positions);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = openCrxController;
