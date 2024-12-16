const axios = require('axios');
const config = require('../utils/config');

class openCrxService {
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
            return openCrxService.filterAccounts(accounts);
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
            return await openCrxService.filterSalesOrders(salesOrders);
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
                const productDetails = await openCrxService.fetchLinkedResource(position.product?.['@href']);
                return {
                    identity: position.identity,
                    productDescription: position.productDescription || null,
                    quantity: parseFloat(position.quantity) || null,
                    pricePerUnit: parseFloat(position.pricePerUnit) || null,
                    amount: parseFloat(position.amount) || null,
                    product: productDetails || { name: 'Unknown Product', productNumber: 'Unknown', description: 'Unknown' },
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
            let salesmanDetails  = null;

            // Customer filtern
            if (salesOrder.customer?.['@href']) {
                customerDetails = await openCrxService.fetchLinkedResource(salesOrder.customer['@href']);
            } else {
                console.log(`No customer HREF found for Sales Order ${salesOrder.identity}`);
            }

            // SalesRep filtern
            if (salesOrder.salesRep?.['@href']) {
                salesmanDetails = await openCrxService.fetchLinkedResource(salesOrder.salesRep['@href']);
            } else {
                console.log(`No salesRep HREF found for Sales Order ${salesOrder.identity}`);
            }

            // Positionen abrufen
            const positions = await openCrxService.fetch_Positions(salesOrder['@href']);

            return {
                identity: salesOrder.identity,
                name: salesOrder.name || null,
                contractNumber: salesOrder.contractNumber || null,
                totalAmount: salesOrder.totalAmount || null,
                customer: customerDetails || { name: 'Unknown Customer', governmentId: 'Unknown' },
                salesman: salesmanDetails || { name: 'Unknown Salesman', governmentId: 'Unknown' },
                createdAt: salesOrder.createdAt || null,
                positions: positions,
            };
        }));
    }
}

module.exports = openCrxService;
