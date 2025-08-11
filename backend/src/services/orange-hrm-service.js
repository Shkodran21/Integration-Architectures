const axios = require('axios');
const config = require('../utils/config');
const OrangeHrmController = require('../controller/orange-hrm-Controller');

class OrangeHrmService {
    static async getBearerToken() {
        try {
            const params = new URLSearchParams();
            params.append('grant_type', 'password');
            params.append('client_id', config.orangeHRM.clientId);
            params.append('client_secret', config.orangeHRM.clientSecret);
            params.append('username', config.orangeHRM.username);
            params.append('password', config.orangeHRM.password);

            const response = await axios.post(
                config.orangeHRM.authUrl,
                params.toString(),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'Accept': 'application/json',
                    },
                    // timeout: 10000,
                }
            );

            if (response.data && response.data.access_token) {
                return response.data.access_token;
            } else {
                throw new Error('Bearer token not found in response.');
            }
        } catch (error) {
            console.error('Error fetching Bearer Token:', error.response?.data || error.message);
            throw error;
        }
    }

    static async fetchEmployees() {
        try {
            const token = await OrangeHrmService.getBearerToken();

            const response = await axios.get(
                `${config.orangeHRM.baseUrl}${config.orangeHRM.endpoints.employees}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    // timeout: 10000,
                }
            );

            const employees = response.data.data || [];
            const filteredEmployees = employees.map(employee => ({
                code: employee.code || null,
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
            console.error('Error fetching employees:', error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * Bonus nach OrangeHRM schreiben (CEO-Writeback).
     * @param {number|string} employeeId - OrangeHRM-Employee-ID (String empfohlen)
     * @param {number} year  - Leistungsjahr
     * @param {number} valueEUR - Gesamtbonus in EUR (z. B. totalBonus)
     * @returns {Promise<{ok:boolean, status:number, data:any}|{skipped:true, reason:string}>}
     */
    static async pushBonus(employeeId, year, valueEUR) {

        if (config.orangeHRM.pushBonus === false) {
            return { skipped: true, reason: 'pushBonus disabled via config' };
        }


        const empId = String(employeeId ?? '').trim();
        if (!empId) throw new Error('pushBonus: employeeId is required');

        const yr = Number.parseInt(year, 10);
        if (!Number.isFinite(yr)) throw new Error('pushBonus: year must be a number');

        // sauber auf 2 Nachkommastellen runden
        const toMoney = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
        const amount = toMoney(valueEUR);

        const token = await OrangeHrmService.getBearerToken();


        const form = new URLSearchParams();
        form.append('year', String(yr));
        form.append('value', String(amount));

        const bonusPath = config.orangeHRM.endpoints.bonus.replace('{id}', empId);
        const url = `${config.orangeHRM.baseUrl}${bonusPath}`;

        const doPost = async (bearer) => axios.post(
            url,
            form.toString(),
            {
                headers: {
                    'Authorization': `Bearer ${bearer}`,
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Accept': 'application/json',
                },
                // timeout: 10000,
            }
        );

        try {
            const res = await doPost(token);
            return { ok: true, status: res.status, data: res.data };
        } catch (err) {

            if (err.response && err.response.status === 401) {
                const fresh = await OrangeHrmService.getBearerToken();
                const res = await doPost(fresh);
                return { ok: true, status: res.status, data: res.data };
            }

            const status = err.response?.status;
            const data = err.response?.data;
            throw new Error(`OrangeHRM pushBonus failed${status ? ` (${status})` : ''}: ${JSON.stringify(data) || err.message}`);
        }
    }
}

module.exports = OrangeHrmService;
