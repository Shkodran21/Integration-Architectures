// bootstrap/run-initial-sync.js  (oder dein bisheriger Dateiname)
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

        // B) NEU: Alle Orders aus OpenCRX importieren und in Collection "orders" upserten
        //    - gesteuert über ENV:
        //        SYNC_ORDERS_ON_START=true|false (default: true)
        //        SYNC_ORDERS_YEAR=YYYY          (optional)
        const syncOrdersEnabled = (process.env.SYNC_ORDERS_ON_START || 'true') === 'true';
        if (syncOrdersEnabled) {
            const yearEnv = process.env.SYNC_ORDERS_YEAR;
            const year = yearEnv ? Number(yearEnv) : undefined;

            console.log("→ Initial Orders Import aus OpenCRX…", year ? `(Year=${year})` : '(alle Jahre)');
            const ordersSync = await OpenCRXService.syncAllOrdersToCollection({ year });
            console.log("→ Orders Sync Summary:", {
                totalSalesmen: ordersSync.totalSalesmen,
                totalOrders: ordersSync.totalOrders
            });
        } else {
            console.log("→ Orders-Import beim Start ist deaktiviert (SYNC_ORDERS_ON_START=false).");
        }

        // C) (Bestehend) Performance-Rohdaten (XML) holen und transformieren
        const rawPerformanceData = await OpenCRXService.fetchPerformanceRawXML();

        // D) (Bestehend) zu strukturierter Performance-Datenstruktur filtern
        const externalPerformanceData = await OpenCRXService.filterPerformanceRecords(rawPerformanceData);

        if (!Array.isArray(externalPerformanceData)) {
            throw new Error("OpenCRX response is not an array. Check structure.");
        }

        console.log("→ Daten für Speicherung:", JSON.stringify(externalPerformanceData, null, 2));

        // E) (Bestehend) Speichern/Updaten in MongoDB
        //    Hinweis: Deine neue Logik für Sales-Bonus basiert jetzt auf Orders (Summe orderBonus).
        //    Dieser Schritt schreibt weiterhin die externen Grunddaten; die eigentliche SalesBonus-
        //    Berechnung erfolgt später per Endpoint / Recalc aus den Orders.
        for (const entry of externalPerformanceData) {
            await PerformanceRecordService.updatePerformance(entry.sid, entry.year, entry);
        }

        // F) Writeback nach OrangeHRM (optional/später)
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
