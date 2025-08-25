/**
 * Controller: Performance Record (angepasste Methodennamen)
 *
 * Exporte (passen 1:1 zu deinen Routen):
 *  - getAll
 *  - getBySalesman
 *  - create
 *  - update
 *  - deleteOne
 *  - deleteMany
 *  - recomputeSalesBonus
 *  - setCustomerSatisfaction
 *  - ceoApprove
 *  - salesmanConfirm
 *  - salesmanReject
 *  - hrResetAfterReject
 *  - ceoWriteback
 *
 * Achtung:
 * - Rollen-/Auth-Prüfungen bitte in den Routes via Middleware (checkAuthorization) machen.
 * - Dieser Controller liefert nackte Arrays/Objekte (kein {ok:true}), damit es zu deiner alten Spec passt.
 */

const PerformanceService = require('../services/performance-record-service');

/* ------------------------ Helpers ------------------------ */

function httpCodeFromError(msg = '') {
    const m = String(msg || '').toLowerCase();
    if (m.includes('not found')) return 404;
    if (m.includes('read-only')) return 409;
    if (m.includes('cannot')) return 409;
    if (m.includes('already')) return 409;
    if (m.includes('missing')) return 400;
    if (m.includes('invalid')) return 400;
    if (m.includes('unauthorized')) return 401;
    if (m.includes('forbidden')) return 403;
    return 500;
}

function send(res, data, code = 200) {
    return res.status(code).json(data);
}

function fail(res, err) {
    const code = httpCodeFromError(err?.message);
    return res.status(code).json({ error: err?.message || 'Internal error' });
}

/* ------------------------ Controller Actions (NAMED as requested) ------------------------ */

// GET /performance-record?stage=...
exports.getAll = async (req, res) => {
    try {
        const filter = {};
        if (req.query.stage) filter.stage = String(req.query.stage);
        const rows = await PerformanceService.getAllPerformances(filter);
        return send(res, rows, 200); // nacktes Array
    } catch (e) {
        return fail(res, e);
    }
};

// GET /performance-record/salesman/:sid
exports.getBySalesman = async (req, res) => {
    try {
        const { sid } = req.params;
        const rows = await PerformanceService.getPerformancesBySalesmansid(sid);
        return send(res, rows, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// POST /performance-record
exports.create = async (req, res) => {
    try {
        const rec = await PerformanceService.createPerformance(req.body || {});
        return send(res, rec, 201);
    } catch (e) {
        return fail(res, e);
    }
};

// PATCH /performance-record/:sid/:year
exports.update = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const rec = await PerformanceService.updatePerformance(sid, year, req.body || {});
        return send(res, rec, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// DELETE /performance-record/:sid/:year
exports.deleteOne = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const deleted = await PerformanceService.deleteOnePerformance(sid, year);
        return send(res, deleted, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// DELETE /performance-record/:sid
exports.deleteMany = async (req, res) => {
    try {
        const { sid } = req.params;
        const count = await PerformanceService.deleteManyPerformances(sid);
        return send(res, { deletedCount: count }, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// POST /performance-record/:sid/:year/recalculate-sales
exports.recomputeSalesBonus = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const rec = await PerformanceService.recomputeSalesBonus(sid, year);
        // Optional: 201, falls neu erstellt – hier bleiben wir konsistent bei 200
        return send(res, rec, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// PATCH /performance-record/:sid/:year/satisfaction
exports.setCustomerSatisfaction = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const payload = {
            value: req.body?.value,
            byUserId: req.user?._id || 'user',
            byRole: (req.user?.role || 'HR').toUpperCase(),
            comment: req.body?.comment || ''
        };
        const rec = await PerformanceService.setCustomerSatisfaction(sid, year, payload);
        return send(res, rec, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// POST /performance-record/:sid/:year/approve (CEO approve, kein Writeback hier)
exports.ceoApprove = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const rec = await PerformanceService.approveByCeo(sid, year, {
            byUserId: req.user?._id || 'ceo',
            comment: req.body?.comment || ''
        });
        return send(res, rec, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// POST /performance-record/:sid/:year/confirm (Salesman ACCEPT)
exports.salesmanConfirm = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const rec = await PerformanceService.confirmBySalesman(sid, year, {
            byUserId: req.user?._id || 'salesman',
            note: req.body?.note || ''
        });
        return send(res, rec, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// POST /performance-record/:sid/:year/reject (Salesman REJECT)
exports.salesmanReject = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const rec = await PerformanceService.rejectBySalesman(sid, year, {
            byUserId: req.user?._id || 'salesman',
            note: req.body?.note || ''
        });
        return send(res, rec, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// POST /performance-record/:sid/:year/hr-reset (HR Reset nach Reject)
exports.hrResetAfterReject = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const rec = await PerformanceService.hrResetAfterReject(sid, year, {
            byUserId: req.user?._id || 'hr',
            note: req.body?.note || '',
            customerSatisfaction: req.body?.customerSatisfaction,
            bonusFromSatisfaction: req.body?.bonusFromSatisfaction
        });
        return send(res, rec, 200);
    } catch (e) {
        return fail(res, e);
    }
};

// POST /performance-record/:sid/:year/push (CEO → Writeback NUR nach ACCEPTED)
exports.ceoWriteback = async (req, res) => {
    try {
        const { sid, year } = req.params;
        const rec = await PerformanceService.pushToOrange(sid, year);
        return send(res, rec, 200);
    } catch (e) {
        return fail(res, e);
    }
};
