const Salesman = require('../models/salesman-model');

class SalesmanService {
    async getAllSalesmen() {
        try {
            return await Salesman.find();
        } catch (error) {
            throw new Error('Fehler beim Abrufen der Verkäufer');
        }
    }

    async getSalesmanBysid(sid) {
        try {
            return await Salesman.findOne({ sid }); // Suche über sid
        } catch (error) {
            throw new Error('Fehler beim Abrufen des Verkäufers');
        }
    }

    async createSalesman(salesmanData) {
        try {
            const salesman = new Salesman(salesmanData);
            return await salesman.save();
        } catch (error) {
            throw new Error('Fehler beim Erstellen des Verkäufers');
        }
    }

    async updateSalesman(sid, salesmanData) {
        try {
            return await Salesman.findOneAndUpdate({ sid }, salesmanData, { new: true }); // Update über sid
        } catch (error) {
            throw new Error('Fehler beim Aktualisieren des Verkäufers');
        }
    }

    async deleteSalesman(sid) {
        try {
            return await Salesman.findOneAndDelete({ sid }); // Löschen über sid
        } catch (error) {
            throw new Error('Fehler beim Löschen des Verkäufers');
        }
    }
}

module.exports = new SalesmanService();
