const axios = require('axios');
const config = require('../utils/config');


class openCrxController {

    static async fetch_Accounts() {
        try {
            const response = await axios.get(`${config.openCRX.baseUrl}${config.openCRX.accounts}`,{
                auth: {
                    username: config.openCRX.auth.username,
                    password: config.openCRX.auth.password
                }
            });
            return response.data;
        } catch (error) {

        }
    }

    static async fetch_salesOrders() {
        try {
            const response = await axios.get(`${config.openCRX.baseUrl}${config.openCRX.salesOrders}`,{
                auth: {
                    username: config.openCRX.auth.username,
                    password: config.openCRX.auth.password
                }
            });
            return response.data;
        } catch (error) {

        }
    }
    static async fetch_position() {
        try {
            const response = await axios.get(`${config.openCRX.baseUrl}${config.openCRX.position}`,{
                auth: {
                    username: config.openCRX.auth.username,
                    password: config.openCRX.auth.password
                }
            });
            return response.data;
        } catch (error) {

        }
    }

}


module.exports = openCrxController;
