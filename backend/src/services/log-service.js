const LogService = {
    async logBonusRequest(performanceRecord) {
        console.log("Logging Bonus Request...");
        console.log(`Salesman ID: ${performanceRecord.sID}, Total Sales: ${performanceRecord.totalSales}`);

        // Optional: Hier Daten in MongoDB speichern
        // const Log = require('../models/log-model');
        // await Log.create({ sID: performanceRecord.sID, totalSales: performanceRecord.totalSales });

        return true; // Logging erfolgreich
    }
};

module.exports = LogService;
