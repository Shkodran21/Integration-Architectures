const PerformanceService = require('../services/performance-service');
const LogService = require('../services/log-service');
const NotificationService = require('../services/notification-service');

const PerformanceController = {
    async handlePerformanceProcess(req, res) {
        try {
            console.log("Starting BPMN process: Fetch, Review, and Log Performance Records");

            // Step 1: Fetch performance records
            const performanceRecords = await PerformanceService.fetchPerformanceRecords();

            // Step 2: Review (Simuliert: Entscheide, ob ein Bonus berechtigt ist)
            for (const record of performanceRecords) {
                if (record.totalSales > 5000) {
                    await LogService.logBonusRequest(record); // Loggen des Bonus
                } else {
                    await NotificationService.notifyAdmin(record); // Benachrichtigung bei Ablehnung
                }
            }

            res.status(200).send("BPMN Process completed successfully!");
        } catch (error) {
            console.error("Error in BPMN process:", error.message);
            res.status(500).send("BPMN Process failed");
        }
    }
};

module.exports = PerformanceController;
