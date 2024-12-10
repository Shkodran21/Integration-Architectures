const axios = require('axios');
const config = require('../utils/config');

class orangeHrmController {

    static async getBearerToken() {
        try {
            const response = await axios.post(config.orangeHRM.authUrl, {
                grant_type: 'password',
                client_id: config.orangeHRM.clientId,
                client_secret: config.orangeHRM.clientSecret,
                username: config.orangeHRM.username,
                password: config.orangeHRM.password,
            });
            return response.data.access_token;
        } catch (error) {
            console.error('Bearer Token could not be fetched!', error.message);
            throw error;
        }
    }

    static async fetchEmployees() {
        try {
            const token = await orangeHrmController.getBearerToken();
            const response = await axios.get(`${config.orangeHRM.baseUrl}${config.orangeHRM.endpoints.employees}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            return response.data;
        } catch (error) {
            console.log('Employees could not be fetched!',error.message);
            throw error;
        }
    }
}



module.exports= orangeHrmController;




