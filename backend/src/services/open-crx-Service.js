const axios = require('axios');
const config = require('../utils/config');

class openCrxService {
    static async fetch_Accounts() {
        try {
            // API-Aufruf
            const response = await axios.get(`${config.openCRX.baseUrl}${config.openCRX.endpoints.accounts}`, {
                auth: {
                    username: 'guest',
                    password: 'guest',
                },
            });

            // Antwort-Daten (JSON)
            const accounts = response.data.objects || []; // 'objects' ist ein Beispiel; passe es an, falls die Struktur anders ist

            // Filterung der relevanten Attribute
            const filteredAccounts = accounts.map(account => ({
                governmentId: account.governmentId || null,
                fullName: account.fullName || null,
                vcard: account.vcard || null,
                accountRating: account.accountRating || null,
            }));

            return filteredAccounts;
        } catch (error) {
            console.error('Error fetching or filtering accounts:', error.message);
            throw error; // Fehler weiterwerfen
        }
    }


    static async fetch_SalesOrders() {
        try {
            // API-Aufruf
            const response = await axios.get(`${config.openCRX.baseUrl}${config.openCRX.endpoints.salesOrders}`,
                {
                    auth: {
                        username: "guest",
                        password: "guest",
                    },
                }
            );

            // SalesOrder-Daten aus der JSON-Antwort extrahieren
            const salesOrders = response.data.objects || []; // Passe an, falls die JSON-Struktur anders ist

            // Gefilterte SalesOrder-Daten
            const filteredSalesOrders = salesOrders.map((salesOrder) => ({
                identity: salesOrder.identity,
                name: salesOrder.name || null,
                contractNumber: salesOrder.contractNumber || null,
                totalAmount: salesOrder.totalAmount || null,
                totalAmountIncludingTax: salesOrder.totalAmountIncludingTax || null,
                totalTaxAmount: salesOrder.totalTaxAmount || null,
                customer: salesOrder.customer?.href || null,
                salesRep: salesOrder.salesRep?.href || null,
                contractState: salesOrder.contractState || null,
                contractCurrency: salesOrder.contractCurrency || null,
                pricingState: salesOrder.pricingState || null,
                modifiedAt: salesOrder.modifiedAt || null,
                createdAt: salesOrder.createdAt || null,
            }));

            return filteredSalesOrders;
        } catch (error) {
            console.error("Error fetching or filtering sales orders:", error.message);
            throw error; // Fehler weiterwerfen
        }
    }

    static async getFilteredPositions(salesOrderId) {
        const response = await axios.get(
            `${config.openCRX.baseUrl}${config.openCRX.endpoints.position.replace('{id}', salesOrderId)}`,
            {
                auth: {
                    username: config.openCRX.auth.username,
                    password: config.openCRX.auth.password,
                },
            });
        // Optional: Filterung der Daten
        return response.data.objects.map(position => ({
            productId: position.productId,
            quantity: position.quantity,
            pricePerUnit: position.pricePerUnit,
        }));
    }

    static async fetch_Positions(salesOrderId) {
        try {
            // Erstelle die URL mit der salesOrderID
            const url = `${config.openCRX.baseUrl}/org.opencrx.kernel.contract1/provider/CRX/segment/Standard/salesOrder/${salesOrderId}/position`;

            // API-Aufruf
            const response = await axios.get(url, {
                auth: {
                    username: config.openCRX.auth.username,
                    password: config.openCRX.auth.password,
                },
                headers: {
                    "Content-Type": "application/json",
                },
            });

            // Antwortdaten extrahieren und filtern
            const positions = response.data.objects || [];
            const filteredPositions = positions.map((position) => ({
                name: position.name || null,
                productDescription: position.productDescription || null,
                pricePerUnit: parseFloat(position.pricePerUnit) || null,
                quantity: parseFloat(position.quantity) || null,
                amount: parseFloat(position.amount) || null,
                baseAmount: parseFloat(position.baseAmount) || null,
                taxAmount: parseFloat(position.taxAmount) || null,
                discountAmount: parseFloat(position.discountAmount) || null,
                quantityBackOrdered: parseFloat(position.quantityBackOrdered) || null,
                quantityShipped: parseFloat(position.quantityShipped) || null,
                pricingState: position.pricingState || null,
                modifiedAt: position.modifiedAt || null,
                createdAt: position.createdAt || null,
                product: position.product?.href || null,
                positionNumber: position.positionNumber || null,
            }));

            return filteredPositions;
        } catch (error) {
            console.error("Error fetching or filtering positions:", error.message);
            throw error;
        }
    }

}

module.exports = openCrxService;
