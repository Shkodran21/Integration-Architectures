const SalesmanService = require('../services/salesman-service');

class SalesmanController {
    async getAllSalesmen(req, res) {
        try {
            const salesmen = await SalesmanService.getAllSalesmen();
            res.status(200).json(salesmen);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async getSalesmanBysid(req, res) {
        try {
            const salesman = await SalesmanService.getSalesmanBysid(req.params.sid);
            if (!salesman) {
                return res.status(404).json({ message: 'Verkäufer nicht gefunden' });
            }
            res.status(200).json(salesman);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async createSalesman(req, res) {
        try {
            const salesman = await SalesmanService.createSalesman(req.body);
            res.status(201).json(salesman);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async updateSalesman(req, res) {
        try {
            const salesman = await SalesmanService.updateSalesman(req.params.sid, req.body);
            if (!salesman) {
                return res.status(404).json({ message: 'Verkäufer nicht gefunden' });
            }
            res.status(200).json(salesman);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }

    async deleteSalesman(req, res) {
        try {
            const salesman = await SalesmanService.deleteSalesman(req.params.sid);
            if (!salesman) {
                return res.status(404).json({ message: 'Verkäufer nicht gefunden' });
            }
            res.status(200).json({ message: 'Verkäufer erfolgreich gelöscht' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
}

module.exports = new SalesmanController();
