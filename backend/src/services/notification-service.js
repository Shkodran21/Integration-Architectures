const NotificationService = {
    async notifyAdmin(performanceRecord) {
        console.log("Notifying Admin...");
        console.log(`Salesman ${performanceRecord.sID} is not eligible for a bonus. Total Sales: ${performanceRecord.totalSales}`);

        // Optional: Hier könnte eine E-Mail oder Benachrichtigung ausgelöst werden
        return true; // Notification erfolgreich
    }
};

module.exports = NotificationService;
