const Salesman = require('../models/salesman-model');

class SalesmanService {
    async getAllSalesmen() {
        return Salesman.find();
    }

    async getSalesmanBysid(sid) {
        return Salesman.findOne({ sid });
    }

    async createSalesman(salesmanData) {
        try {
            const salesman = new Salesman(salesmanData);
            return await salesman.save();
        } catch (err) {
            if (err && err.code === 11000 && err.keyPattern && err.keyPattern.sid) {
                const e = new Error('SID bereits vergeben (E11000 Duplicate Key).');
                e.status = 409;
                throw e;
            }
            if (err.name === 'ValidationError') {
                const details = Object.values(err.errors).map(e => e.message).join('; ');
                const e = new Error(`Validierung fehlgeschlagen: ${details}`);
                e.status = 400;
                throw e;
            }
            if (err.name === 'CastError') {
                const e = new Error(`Ungültiger Datentyp für Feld "${err.path}".`);
                e.status = 400;
                throw e;
            }
            err.status = 500;
            throw err;
        }
    }

    async updateSalesman(sid, salesmanData) {
        try {
            const doc = await Salesman.findOneAndUpdate({ sid }, salesmanData, { new: true, runValidators: true });
            return doc;
        } catch (err) {
            if (err.name === 'ValidationError') {
                const details = Object.values(err.errors).map(e => e.message).join('; ');
                const e = new Error(`Validierung fehlgeschlagen: ${details}`);
                e.status = 400;
                throw e;
            }
            err.status = 500;
            throw err;
        }
    }

    async deleteSalesman(sid) {
        return Salesman.findOneAndDelete({ sid });
    }
}

module.exports = new SalesmanService();
