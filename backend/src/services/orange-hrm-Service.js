const axios = require('axios');
const config = require('../utils/config');
const OrangeHrmController = require('../controller/orange-hrm-Controller'); // Importing the token-fetching service

class OrangeHrmService {
    static async getBearerToken() {
        try {
            const response = await axios.post(config.orangeHRM.authUrl, {
                grant_type: 'password',
                client_id: config.orangeHRM.clientId,
                client_secret: config.orangeHRM.clientSecret,
                username: config.orangeHRM.username,
                password: config.orangeHRM.password,
            });

            if (response.data && response.data.access_token) {
                return response.data.access_token;
            } else {
                throw new Error('Bearer token not found in response.');
            }
        } catch (error) {
            console.error('Error fetching Bearer Token:', error.message);
            throw error;
        }
    }

    static async fetchEmployees() {
        try {
            // Fetch the Bearer Token dynamically
            const token = await OrangeHrmService.getBearerToken();

            // Make the request for employees
            const response = await axios.get(`${config.orangeHRM.baseUrl}${config.orangeHRM.endpoints.employees}`, {
                headers: {
                    Authorization: `Bearer ${token}` // Use the Bearer Token
                }
            });

            // Return the data (filtered, if necessary)
            const employees = response.data.data || [];
            const filteredEmployees = employees.map(employee => ({
                firstName: employee.firstName || null,
                lastName: employee.lastName || null,
                employeeId: employee.employeeId || null,
                fullName: employee.fullName || null,
                dob: employee.dob || null,
                jobTitle: employee.jobTitle || null,
                unit: employee.unit || null,
                supervisor: employee.supervisor?.map(sup => ({
                    name: sup.name || null,
                    id: sup.id || null,
                })) || null,
            }));

            return filteredEmployees;
        } catch (error) {
            console.error('Error fetching employees:', error.message);
            throw error;
        }
    }
}

module.exports = OrangeHrmService;
