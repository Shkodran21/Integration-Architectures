const openCrxService = require('../services/open-crx-Service');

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

            const positions = await openCrxService.fetch_Positions(salesOrderId);
            res.status(200).json(positions);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = openCrxController;
