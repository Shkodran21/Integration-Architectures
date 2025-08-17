const axios = require('axios');
const config = require('../utils/config');
const xml2js = require('xml2js');
const fs = require('fs');

const OrderService = require('./order-service');

class OpenCrxService {
    // --------------------------
    // ACCOUNTS
    // --------------------------
    static async fetch_Accounts() {
        try {
            const response = await axios.get(
                `${config.openCRX.baseUrl}${config.openCRX.endpoints.accounts}`,
                {
                    auth: {
                        username: config.openCRX.auth.username,
                        password: config.openCRX.auth.password,
                    },
                    headers: { Accept: 'application/json' },
                    timeout: 30000,
                }
            );
            const accounts = response.data.objects || [];
            return OpenCrxService.filterAccounts(accounts);
        } catch (error) {
            console.error('Error fetching accounts:', error.message);
            throw error;
        }
    }

    static filterAccounts(accounts) {
        return accounts.map(account => ({
            governmentId: account.governmentId || null,
            fullName: account.fullName || null,
            vcard: account.vcard || null,
            accountRating: account.accountRating || null,
        }));
    }

    // --------------------------
    // SALES ORDERS (JSON)
    // --------------------------
    static async fetch_SalesOrders() {
        try {
            const response = await axios.get(
                `${config.openCRX.baseUrl}${config.openCRX.endpoints.salesOrders}`,
                {
                    auth: {
                        username: config.openCRX.auth.username,
                        password: config.openCRX.auth.password,
                    },
                    headers: { Accept: 'application/json' },
                    timeout: 30000,
                }
            );

            const salesOrders = response.data.objects || [];
            return await OpenCrxService.filterSalesOrders(salesOrders);
        } catch (error) {
            console.error('Error fetching sales orders:', error.message);
            throw error;
        }
    }

    static async fetch_Positions(salesOrderHref) {
        const positionsHref = `${salesOrderHref}/position`;
        const response = await axios.get(positionsHref, {
            auth: {
                username: config.openCRX.auth.username,
                password: config.openCRX.auth.password,
            },
            headers: { Accept: 'application/json' },
            timeout: 30000,
        });

        const positions = response.data.objects || [];
        return Promise.all(
            positions.map(async position => {
                const productDetails = await OpenCrxService.fetchLinkedResource(position.product?.['@href']);
                const q = position.quantity != null ? parseFloat(position.quantity) : null;
                const p = position.pricePerUnit != null ? parseFloat(position.pricePerUnit) : null;
                return {
                    identity: position.identity,
                    productDescription: position.productDescription || null,
                    quantity: q,
                    pricePerUnit: p,
                    amount: position.amount != null ? parseFloat(position.amount)
                        : (q != null && p != null ? q * p : null),
                    product: productDetails || {
                        name: 'Unknown Product',
                        productNumber: 'Unknown',
                        description: 'Unknown'
                    },
                };
            })
        );
    }

    static async fetchLinkedResource(href) {
        if (!href) return null;
        try {
            const response = await axios.get(href, {
                auth: {
                    username: config.openCRX.auth.username,
                    password: config.openCRX.auth.password,
                },
                headers: { Accept: 'application/json' },
                timeout: 30000,
            });

            return {
                name: response.data.name || response.data.fullName || 'Unknown',
                productNumber: response.data.productNumber || null,
                description: response.data.description || null,
                governmentId: response.data.governmentId || null,
                accountRating: typeof response.data.accountRating === 'number' ? response.data.accountRating : null,
            };
        } catch (error) {
            console.error(`Error fetching linked resource: ${error.message}`);
            return null;
        }
    }

    static async filterSalesOrders(salesOrders) {
        return Promise.all(salesOrders.map(async salesOrder => {
            let customerDetails = null;
            let salesmanDetails = null;

            if (salesOrder.customer?.['@href']) {
                customerDetails = await OpenCrxService.fetchLinkedResource(salesOrder.customer['@href']);
            }
            if (salesOrder.salesRep?.['@href']) {
                salesmanDetails = await OpenCrxService.fetchLinkedResource(salesOrder.salesRep['@href']);
            }

            const positions = await OpenCrxService.fetch_Positions(salesOrder['@href']);

            return {
                identity: salesOrder.identity,
                '@href': salesOrder['@href'] || null,
                name: salesOrder.name || null,
                contractNumber: salesOrder.contractNumber || null,
                totalAmount: salesOrder.totalAmount != null ? parseFloat(salesOrder.totalAmount) : null,
                customer: customerDetails || { name: 'Unknown Customer', governmentId: 'Unknown', accountRating: null },
                salesman: salesmanDetails || { name: 'Unknown Salesman', governmentId: 'Unknown' },
                createdAt: salesOrder.createdAt || null,
                positions: positions,
            };
        }));
    }

    // --------------------------
    // SALES ORDERS (XML) – belassen
    // --------------------------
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
            timeout: 30000,
        };

        try {
            const response = await axios.get(`${baseUrl}${endpoint}`, axiosConfig);
            fs.writeFileSync('opencrx_response.xml', response.data);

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
        const results = [];
        for (const order of rawSalesOrders) {
            const salesRepHref = order.salesRep?.['xlink:href'] || order.salesRep?.['href'];
            const createdAt = order.createdAt;
            const totalAmount = order.totalAmount;

            if (!salesRepHref || !createdAt || !totalAmount) continue;

            const salesmanDetails = await OpenCrxService.fetchLinkedResource(salesRepHref);
            const sid = salesmanDetails?.governmentId || null;
            if (!sid) continue;

            const totalSales = parseFloat(totalAmount) || 0;
            const customerSatisfaction = 7 + Math.random() * 3;

            results.push({
                sid,
                year: new Date(createdAt).getFullYear(),
                totalSales: parseFloat(totalSales.toFixed(2)),
                customerSatisfaction: parseFloat(customerSatisfaction.toFixed(2)),
            });
        }
        return results;
    }

    // --------------------------
    // NEU: Mapping/Sync in Collection "orders"
    // --------------------------

    static toOrderDocsForCollection(sid, salesOrders = []) {
        return salesOrders.map(o => {
            const lastId = o.identity ? String(o.identity).split('/').pop() : null;
            const orderNo = o.contractNumber || o.name || lastId || null;

            return {
                orderNo,
                opencrxSalesOrderId: o['@href'] || o.identity || null,
                clientName: o.customer?.name || '',
                clientRanking: (typeof o.customer?.accountRating === 'number') ? o.customer.accountRating : null,
                createdAt: o.createdAt || new Date().toISOString(),
                positions: Array.isArray(o.positions) ? o.positions.map(p => ({
                    productDescription: p.productDescription ?? '',
                    quantity: p.quantity != null ? Number(p.quantity) : 0,
                    pricePerUnit: p.pricePerUnit != null ? Number(p.pricePerUnit) : 0,
                    amount: p.amount != null
                        ? Number(p.amount)
                        : ((p.quantity != null && p.pricePerUnit != null)
                            ? Number(p.quantity) * Number(p.pricePerUnit)
                            : 0),
                })) : [],
            };
        });
    }

    /**
     * Holen + Upsert nur für einen SID (+ optional Jahr).
     */
    static async syncOrdersToCollectionBySid({ sid, year }) {
        if (!sid) {
            const err = new Error('syncOrdersToCollectionBySid: "sid" ist erforderlich.');
            err.status = 400;
            throw err;
        }

        const all = await OpenCrxService.fetch_SalesOrders();
        const sidStr = String(sid);

        const filtered = all.filter(o => {
            const govId = o?.salesman?.governmentId ? String(o.salesman.governmentId) : '';
            if (govId !== sidStr) return false;
            if (!year) return true;
            const d = o.createdAt ? new Date(o.createdAt) : null;
            return d && !isNaN(d.getTime()) && d.getUTCFullYear() === Number(year);
        });

        const docs = OpenCrxService.toOrderDocsForCollection(sid, filtered);
        const result = await OrderService.upsertOrdersBatch(sid, docs);

        return { importedCount: docs.length, result };
    }

    /**
     * NEU: Holen + Upsert für ALLE SalesOrders (über alle Salesmen),
     * optional auf Jahr filtern. Gruppiert per SID.
     */
    static async syncAllOrdersToCollection({ year } = {}) {
        console.log('[OpenCrxService] Initial full orders sync gestartet...');
        const all = await OpenCrxService.fetch_SalesOrders();

        // optional: Jahresfilter
        const byYear = year
            ? all.filter(o => {
                const d = o.createdAt ? new Date(o.createdAt) : null;
                return d && !isNaN(d.getTime()) && d.getUTCFullYear() === Number(year);
            })
            : all;

        // nach SID gruppieren (salesman.governmentId)
        const grouped = new Map();
        for (const o of byYear) {
            const sid = o?.salesman?.governmentId;
            if (!sid) continue;
            if (!grouped.has(sid)) grouped.set(sid, []);
            grouped.get(sid).push(o);
        }

        let totalDocs = 0;
        const results = [];
        for (const [sid, orders] of grouped.entries()) {
            const docs = OpenCrxService.toOrderDocsForCollection(sid, orders);
            totalDocs += docs.length;
            const result = await OrderService.upsertOrdersBatch(sid, docs);
            results.push({ sid, count: docs.length, upsert: result });
        }

        console.log(`[OpenCrxService] Initial full orders sync beendet. Salesmen: ${results.length}, Orders: ${totalDocs}`);
        return { totalSalesmen: results.length, totalOrders: totalDocs, details: results };
    }

    /**
     * NEU: Bootstrap-Helfer für App-Start.
     * - Gesteuert über ENV: SYNC_ORDERS_ON_START (default: 'true')
     * - Optional: SYNC_ORDERS_YEAR (z. B. '2024'); leer => alle Jahre
     * - Wartet automatisch auf Mongoose-Connection, falls vorhanden.
     */
    static async bootstrapSyncOrdersOnStart() {
        const enabled = (process.env.SYNC_ORDERS_ON_START || 'true') === 'true';
        if (!enabled) {
            console.log('[OpenCrxService] Startup-Orders-Sync übersprungen (SYNC_ORDERS_ON_START=false)');
            return;
        }

        const yearEnv = process.env.SYNC_ORDERS_YEAR;
        const year = yearEnv ? Number(yearEnv) : undefined;

        // Wenn Mongoose verwendet wird, auf DB-Ready warten
        let mongoose;
        try { mongoose = require('mongoose'); } catch { /* ignore */ }

        const run = async () => {
            try {
                await OpenCrxService.syncAllOrdersToCollection({ year });
            } catch (err) {
                console.error('[OpenCrxService] Startup-Orders-Sync FEHLGESCHLAGEN:', err.message);
            }
        };

        if (mongoose && mongoose.connection && mongoose.connection.readyState !== 1) {
            mongoose.connection.once('open', run);
        } else {
            await run();
        }
    }
}

module.exports = OpenCrxService;
