    const axios = require('axios');
    const config = require('../utils/config');
    const xml2js = require('xml2js');
    const fs = require("fs");

    class OpenCRXService {

        // Methode zum Abrufen von Accounts
        static async fetch_Accounts() {
            try {
                console.log('Fetching Accounts...');
                const response = await axios.get(`${config.openCRX.baseUrl}${config.openCRX.endpoints.accounts}`, {
                    auth: {
                        username: config.openCRX.auth.username,
                        password: config.openCRX.auth.password,
                    },
                });

                const accounts = response.data.objects || [];
                return OpenCRXService.filterAccounts(accounts);
            } catch (error) {
                console.error('Error fetching accounts:', error.message);
                throw error;
            }
        }

        static filterAccounts(accounts) {
            console.log('Filtering Accounts...');
            return accounts.map(account => ({
                governmentId: account.governmentId || null,
                fullName: account.fullName || null,
                vcard: account.vcard || null,
                accountRating: account.accountRating || null,
            }));
        }

        // Methode zum Abrufen von Sales Orders
        static async fetch_SalesOrders() {
            try {
                //console.log('Fetching Sales Orders...');
                const response = await axios.get(`${config.openCRX.baseUrl}${config.openCRX.endpoints.salesOrders}`, {
                    auth: {
                        username: config.openCRX.auth.username,
                        password: config.openCRX.auth.password,
                    },
                });

                const salesOrders = response.data.objects || [];
                return await OpenCRXService.filterSalesOrders(salesOrders);
            } catch (error) {
                console.error("Error fetching sales orders:", error.message);
                throw error;
            }
        }

        // Methode zum Abrufen von Positionen
        static async fetch_Positions(salesOrderHref) {
            const positionsHref = `${salesOrderHref}/position`;
            //console.log(`Fetching Positions for Sales Order: ${positionsHref}`);

            const response = await axios.get(positionsHref, {
                auth: {
                    username: config.openCRX.auth.username,
                    password: config.openCRX.auth.password,
                },
            });

            const positions = response.data.objects || [];
            //console.log('Positions Response:', positions);

            // Produktinformationen hinzufügen
            return Promise.all(
                positions.map(async position => {
                    const productDetails = await OpenCRXService.fetchLinkedResource(position.product?.['@href']);
                    return {
                        identity: position.identity,
                        productDescription: position.productDescription || null,
                        quantity: parseFloat(position.quantity) || null,
                        pricePerUnit: parseFloat(position.pricePerUnit) || null,
                        amount: parseFloat(position.amount) || null,
                        product: productDetails || {
                            name: 'Unknown Product',
                            productNumber: 'Unknown',
                            description: 'Unknown'
                        },
                    };
                })
            );
        }

        // Hilfsmethode zum Auflösen von HREF-Links
        static async fetchLinkedResource(href) {
            if (!href) return null;

            try {
                console.log(`Fetching Linked Resource from: ${href}`);
                const response = await axios.get(href, {
                    auth: {
                        username: config.openCRX.auth.username,
                        password: config.openCRX.auth.password,
                    },
                });

                return {
                    name: response.data.name || response.data.fullName || 'Unknown',
                    productNumber: response.data.productNumber || null,
                    description: response.data.description || null,
                    governmentId: response.data.governmentId || null,
                };
            } catch (error) {
                console.error(`Error fetching linked resource: ${error.message}`);
                return null;
            }
        }

        // Filter-Methode für Sales Orders mit salesRep, customer und Positionen
        static async filterSalesOrders(salesOrders) {
            console.log('Starting to filter Sales Orders...');
            return Promise.all(salesOrders.map(async salesOrder => {
                let customerDetails = null;
                let salesmanDetails = null;

                // Customer filtern
                if (salesOrder.customer?.['@href']) {
                    customerDetails = await OpenCRXService.fetchLinkedResource(salesOrder.customer['@href']);
                } else {
                    console.log(`No customer HREF found for Sales Order ${salesOrder.identity}`);
                }

                // SalesRep filtern
                if (salesOrder.salesRep?.['@href']) {
                    salesmanDetails = await OpenCRXService.fetchLinkedResource(salesOrder.salesRep['@href']);
                } else {
                    console.log(`No salesRep HREF found for Sales Order ${salesOrder.identity}`);
                }

                // Positionen abrufen
                const positions = await OpenCRXService.fetch_Positions(salesOrder['@href']);

                return {
                    identity: salesOrder.identity,
                    name: salesOrder.name || null,
                    contractNumber: salesOrder.contractNumber || null,
                    totalAmount: salesOrder.totalAmount || null,
                    customer: customerDetails || {name: 'Unknown Customer', governmentId: 'Unknown'},
                    salesman: salesmanDetails || {name: 'Unknown Salesman', governmentId: 'Unknown'},
                    createdAt: salesOrder.createdAt || null,
                    positions: positions,
                };
            }));
        }

        static async fetchPerformanceRawXML() {
            const baseUrl = config.openCRX.baseUrl;
            const endpoint = config.openCRX.endpoints.salesOrders;

            const credentials = {
                username: config.openCRX.auth.username,
                password: config.openCRX.auth.password,
            };

            const axiosConfig = {
                headers: { 'Accept': 'application/xml' },
                auth: credentials,
            };

            try {
                console.log("Fetching Raw Performance Records (XML)...");
                const response = await axios.get(`${baseUrl}${endpoint}`, axiosConfig);

                // Debug: XML speichern
                const fs = require('fs');
                fs.writeFileSync('opencrx_response.xml', response.data);
                console.log('Response saved to opencrx_response.xml');

                // XML parsen
                const parser = new xml2js.Parser({ explicitArray: false, mergeAttrs: true });
                const parsed = await parser.parseStringPromise(response.data);

                const resultSet = parsed['org.openmdx.kernel.ResultSet'];
                const rawRecords = resultSet?.['org.opencrx.kernel.contract1.SalesOrder'];

                if (!rawRecords) {
                    throw new Error("No SalesOrders found in parsed XML response.");
                }

                return Array.isArray(rawRecords) ? rawRecords : [rawRecords];
            } catch (err) {
                console.error("Fehler beim Abrufen der XML-Performance-Daten:", err.message);
                throw err;
            }
        }

        static async filterPerformanceRecords(rawSalesOrders) {
            console.log("Filtering Performance Records...");
            const results = [];

            for (const order of rawSalesOrders) {
                // Unterstütze sowohl xlink:href als auch href
                const salesRepHref = order.salesRep?.['xlink:href'] || order.salesRep?.['href'];
                const createdAt = order.createdAt;
                const totalAmount = order.totalAmount;

                if (!salesRepHref || !createdAt || !totalAmount) {
                    console.log("Übersprungen wegen fehlender Felder:", {
                        salesRepHref,
                        createdAt,
                        totalAmount
                    });
                    continue;
                }

                const salesmanDetails = await OpenCRXService.fetchLinkedResource(salesRepHref);
                const sid = salesmanDetails?.governmentId || null;

                if (!sid) {
                    console.warn(` Kein governmentId für SalesRep unter HREF ${salesRepHref} (Name: ${salesmanDetails?.name})`);
                    continue;
                }

                const totalSales = parseFloat(totalAmount) || 0;
                const customerSatisfaction = 7 + Math.random() * 3;

                results.push({
                    sid,
                    year: new Date(createdAt).getFullYear(),
                    totalSales: parseFloat(totalSales.toFixed(2)),
                    customerSatisfaction: parseFloat(customerSatisfaction.toFixed(2)),
                });
            }

            console.log("Ergebnis:", results);
            return results;
        }










    }
    module.exports = OpenCRXService;








