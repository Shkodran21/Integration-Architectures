/*const { Client, logger } = require("camunda-external-task-client-js");

// Konfiguration für den Camunda-Worker
const config = { baseUrl: "http://localhost:8080/engine-rest", use: logger };
const client = new Client(config);

// Task 1: Fetch Performance Records
client.subscribe("fetch-performance-records", async ({ task, taskService }) => {
    try {
        console.log("Fetching performance records...");
        // Simulierter Datenabruf oder API-Call
        const performanceRecords = [{ sID: "001", totalSales: 7500, year: 2024 }];
        console.log("Fetched Data:", performanceRecords);

        // Logik, um die Daten weiterzugeben oder zu speichern

        await taskService.complete(task); // Task abschließen
    } catch (error) {
        console.error("Error in fetch-performance-records:", error);
        await taskService.handleFailure(task, {
            errorMessage: "Failed to fetch performance records",
            retries: 0,
        });
    }
});

// Task 2: Log Bonus Request
client.subscribe("log-bonus-request", async ({ task, taskService }) => {
    try {
        console.log("Logging bonus request...");
        const requestDetails = task.variables.getAll();
        console.log("Bonus Request Details:", requestDetails);

        // Logik zur Speicherung des Logs (MongoDB o.ä.)

        await taskService.complete(task);
    } catch (error) {
        console.error("Error in log-bonus-request:", error);
    }
});

// Task 3: Notify Admin
client.subscribe("notify-admin", async ({ task, taskService }) => {
    try {
        console.log("Notifying admin...");
        const message = "Admin notification for performance review!";
        console.log(message);

        // Logik für z.B. E-Mail-Versand oder eine andere API-Integration

        await taskService.complete(task);
    } catch (error) {
        console.error("Error in notify-admin:", error);
    }
});

*/
