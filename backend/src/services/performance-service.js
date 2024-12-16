const axios = require('axios');

const PerformanceService = {
    async fetchPerformanceRecords() {
        try {
            console.log("Fetching performance records...");
            const response = await axios.get('http://localhost:3000/api/performance-record'); // OpenCRX-API Endpoint
            console.log("Performance Records:", response.data);
            return response.data; // Rückgabe der Performance-Daten
        } catch (error) {
            console.error("Error fetching performance records:", error.message);
            throw new Error("FetchPerformanceError");
        }
    }
};

module.exports = PerformanceService;
