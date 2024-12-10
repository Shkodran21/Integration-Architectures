const Salesman = require('../models/salesman-model');

class SalesmanService {
    async getAllSalesmen() {
        try {
            return await Salesman.find();
        } catch (error) {
            throw new Error('Fehler beim Abrufen der Verkäufer');
        }
    }

    async getSalesmanBySID(sID) {
        try {
            return await Salesman.findOne({ sID }); // Suche über sID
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

    async updateSalesman(sID, salesmanData) {
        try {
            return await Salesman.findOneAndUpdate({ sID }, salesmanData, { new: true }); // Update über sID
        } catch (error) {
            throw new Error('Fehler beim Aktualisieren des Verkäufers');
        }
    }

    async deleteSalesman(sID) {
        try {
            return await Salesman.findOneAndDelete({ sID }); // Löschen über sID
        } catch (error) {
            throw new Error('Fehler beim Löschen des Verkäufers');
        }
    }
}

module.exports = new SalesmanService();
