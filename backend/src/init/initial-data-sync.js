const PerformanceRecordService = require('../services/performance-record-service'); // Mongo + Bonuslogik
const OpenCRXService = require('../services/open-crx-service'); // nutzt axios für externe Daten
const { syncSalesmenFromOrangeHRM } = require('../services/orangehrm-sync-service');


async function runInitialSync() {
    try {
        console.log("Starte Initial-Sync...");

        // A) Salesman Stammdaten aus OrangeHRM upserten
        console.log("→ Sync Salesmen from OrangeHRM…");
        const salesmenResult = await syncSalesmenFromOrangeHRM();
        console.log("→ Salesmen upserts:", salesmenResult.upserts);

        // 1. Hole rohe Performance-Daten (XML → JSON)
        const rawPerformanceData = await OpenCRXService.fetchPerformanceRawXML();

        // 2. Filtere/transformiere zu strukturierter Performance-Datenstruktur
        const externalPerformanceData = await OpenCRXService.filterPerformanceRecords(rawPerformanceData);

        if (!Array.isArray(externalPerformanceData)) {
            throw new Error("OpenCRX response is not an array. Check structure.");
        }

        console.log("→ Daten für Speicherung:", JSON.stringify(externalPerformanceData, null, 2));

        // 3. Speichere oder aktualisiere jeden Datensatz lokal in MongoDB
        for (const entry of externalPerformanceData) {
            await PerformanceRecordService.updatePerformance(entry.sid, entry.year, entry); // Bonus wird dabei automatisch berechnet
        }

        // 4. Push zurück an OrangeHRM (später)
        // await OrangeHRMService.pushBonus(...);

        console.log("Initial-Sync abgeschlossen");
    } catch (err) {
        console.error("Fehler beim Initial-Sync:");
        console.error("Name:", err.name);
        console.error("Message:", err.message);
        console.error("Stack:", err.stack);

        if (err.response) {
            console.error("HTTP Status:", err.response.status);
            console.error("Response Headers:", err.response.headers);
            console.error("Response Data:", err.response.data);
        }
    }
}

module.exports = runInitialSync;
