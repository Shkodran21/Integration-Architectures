const PerformanceService = require('../services/performance-service');
const LogService = require('../services/log-service');
const NotificationService = require('../services/notification-service');

const PerformanceController = {
    async handlePerformanceProcess(req, res) {
        try {
            console.log("Starting BPMN process: Fetch, Review, and Log Performance Records");

            const performanceRecords = await PerformanceService.fetchPerformanceRecords();

            for (const record of performanceRecords) {
                if (record.totalSales > 5000) {
                    await LogService.logBonusRequest(record);
                } else {
                    await NotificationService.notifyAdmin(record);
                }
            }

            res.status(200).send("BPMN Process completed successfully!");
        } catch (error) {
            console.error("Error in BPMN process:", error.message);
            res.status(500).send("BPMN Process failed");
        }
    },

    async createPerformance(req, res) {
        try {
            const data = req.body;

            // Bonusberechnung
            const bonusFromSatisfaction = data.customerSatisfaction * 1000;
            const bonusFromSales = data.totalSales * 0.01;
            const totalBonus = bonusFromSatisfaction + bonusFromSales;

            // Daten erweitern
            const enrichedData = {
                ...data,
                bonusFromSatisfaction,
                bonusFromSales,
                totalBonus
            };

            const result = await PerformanceService.createPerformance(enrichedData);
            res.status(201).json(result);
        } catch (error) {
            console.error("Error creating performance record:", error.message);
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = PerformanceController;
